import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type pg from 'pg';
import { env, estProduction } from '../config/env.js';
import { hacherMotDePasse } from '../modules/auth/auth.service.js';
import { DOSSIER_DATABASE } from './chemins.js';
import { MISE_A_JOUR_CONTENU } from './migrations.js';

const SEEDS = path.join(DOSSIER_DATABASE, 'seeds');
/** Contenu de référence (copie inchangée de 003_seed_atlas.sql, fourni par le projet de données supcompass-v4), puis ses compléments. */
const FICHIER_CONTENU = 'contenu_atlas_v4.sql';
const FICHIER_COMPLEMENTS = 'complements.sql';
/**
 * Migrations qui mettent à jour le contenu (database/migrations/NNN_maj_*.sql, ex. 004_maj_metiers_v41.sql).
 * Le contenu de référence étant rechargé en v4.0, elles sont rejouées juste après lui (elles sont rejouables).
 */
const MIGRATIONS = path.join(DOSSIER_DATABASE, 'migrations');

/** Identifiants des métiers, dans l'ordre de l'INSERT INTO metier d'une mise à jour (vide s'il n'y en a pas). */
function ordreDesMetiers(sql: string): string[] {
  const bloc =
    /^INSERT INTO metier \([^)]*\) VALUES\s*\n([\s\S]*?)^ON CONFLICT/m.exec(sql)?.[1] ?? '';
  return [...bloc.matchAll(/^\s*\('([^']+)'/gm)].map((m) => m[1]!);
}

async function lireMisesAJour(): Promise<string[]> {
  const fichiers = (await readdir(MIGRATIONS)).filter((f) => MISE_A_JOUR_CONTENU.test(f)).sort();
  return Promise.all(
    fichiers.map(async (f) => sansTransaction(await readFile(path.join(MIGRATIONS, f), 'utf8'))),
  );
}

/** Retire le BEGIN; / COMMIT; du fichier : le seed s'exécute dans notre propre transaction. */
const sansTransaction = (sql: string) =>
  sql.replace(/^\s*BEGIN\s*;\s*$/im, '').replace(/^\s*COMMIT\s*;\s*$/im, '');

const tablesInserees = (sql: string) => [
  ...new Set([...sql.matchAll(/^INSERT INTO ([a-z_0-9]+)/gim)].map((m) => m[1]!.toLowerCase())),
];

type Reference = { table: string; condition: string };

/**
 * Tables qui ne sont pas du contenu mais qui pointent vers du contenu (favoris, relevés d'offres…).
 * Pour chacune : la condition SQL qui garde une ligne seulement si ce qu'elle référence existe encore.
 */
async function tablesDependantes(client: pg.ClientBase, contenu: string[]): Promise<Reference[]> {
  const { rows } = await client.query<{
    table: string;
    ref: string;
    cols: string[];
    refcols: string[];
  }>(
    `SELECT c.conrelid::regclass::text AS table, c.confrelid::regclass::text AS ref,
            ARRAY(SELECT attname FROM pg_attribute WHERE attrelid = c.conrelid AND attnum = ANY (c.conkey))::text[] AS cols,
            ARRAY(SELECT attname FROM pg_attribute WHERE attrelid = c.confrelid AND attnum = ANY (c.confkey))::text[] AS refcols
       FROM pg_constraint c
      WHERE c.contype = 'f'
        AND c.confrelid::regclass::text = ANY ($1)
        AND NOT (c.conrelid::regclass::text = ANY ($1))`,
    [contenu],
  );
  const parTable = new Map<string, string[]>();
  for (const r of rows) {
    const egal = r.cols.map((c, i) => `r.${r.refcols[i]} = s.${c}`).join(' AND ');
    const nul = r.cols.map((c) => `s.${c} IS NULL`).join(' OR ');
    parTable.set(r.table, [
      ...(parTable.get(r.table) ?? []),
      `(${nul} OR EXISTS (SELECT 1 FROM ${r.ref} r WHERE ${egal}))`,
    ]);
  }
  return [...parTable].map(([table, conds]) => ({ table, condition: conds.join(' AND ') }));
}

/**
 * Charge (ou recharge) le contenu de référence et ses mises à jour, en une seule transaction.
 *
 * Rejouable sans perdre les données des utilisateurs : les comptes ne sont pas touchés ; les favoris
 * (et toute autre table qui pointe vers le contenu) sont mis de côté puis remis, sauf s'ils visent
 * un élément qui n'existe plus. Le rang, la date limite et la photo des écoles saisis par l'admin
 * sont gardés.
 * Le reste du contenu modifié dans l'admin revient aux valeurs de référence.
 */
export async function seedContenu(client: pg.ClientBase, log = console.info): Promise<void> {
  const contenu = sansTransaction(await readFile(path.join(SEEDS, FICHIER_CONTENU), 'utf8'));
  const complements = await readFile(path.join(SEEDS, FICHIER_COMPLEMENTS), 'utf8');
  const misesAJour = await lireMisesAJour();
  const tables = [
    ...new Set([
      ...tablesInserees(contenu),
      ...misesAJour.flatMap(tablesInserees),
      ...tablesInserees(complements),
    ]),
  ];

  await client.query('BEGIN');
  try {
    const dependantes = await tablesDependantes(client, tables);
    for (const d of dependantes) {
      await client.query(
        `CREATE TEMP TABLE "_sauve_${d.table}" ON COMMIT DROP AS SELECT * FROM ${d.table}`,
      );
    }
    await client.query(
      `CREATE TEMP TABLE _sauve_ecole ON COMMIT DROP AS
         SELECT id, rang_min, rang_max, deadline, photo, photo_credit FROM ecole`,
    );

    await client.query(`TRUNCATE ${tables.join(', ')} CASCADE`);
    await client.query(contenu);
    // Avant les compléments, qui s'appuient sur le contenu à jour.
    for (const sql of misesAJour) await client.query(sql);
    await client.query(
      `UPDATE ecole e SET rang_min = s.rang_min, rang_max = s.rang_max, deadline = s.deadline,
              photo = s.photo, photo_credit = s.photo_credit
         FROM _sauve_ecole s WHERE s.id = e.id`,
    );
    await client.query(complements);
    // Ordre d'affichage des métiers : celui de la dernière mise à jour qui les liste (la position
    // physique des lignes, utilisée par les compléments, n'est pas garantie après un UPDATE).
    const ordre = misesAJour
      .map(ordreDesMetiers)
      .filter((ids) => ids.length)
      .at(-1);
    if (ordre) {
      await client.query(
        `UPDATE metier m SET ordre = x.n FROM unnest($1::text[]) WITH ORDINALITY AS x(id, n) WHERE x.id = m.id`,
        [ordre],
      );
    }

    for (const d of dependantes) {
      const { rowCount } = await client.query(
        `INSERT INTO ${d.table} SELECT s.* FROM "_sauve_${d.table}" s WHERE ${d.condition}`,
      );
      if (rowCount) log(`  ↺ ${d.table} : ${rowCount} ligne(s) conservée(s)`);
    }
    await client.query('COMMIT');
    log(`  ✓ contenu de référence chargé (${tables.length} tables)`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

/** Crée ou met à jour le compte admin décrit dans .env (ADMIN_EMAIL, ADMIN_PASSWORD…). */
export async function seedComptes(client: pg.ClientBase, log = console.info): Promise<void> {
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    await client.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin')
       ON CONFLICT (email) DO UPDATE
         SET first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name,
             password_hash = EXCLUDED.password_hash, role = 'admin'`,
      [
        env.ADMIN_PRENOM,
        env.ADMIN_NOM,
        env.ADMIN_EMAIL.toLowerCase(),
        await hacherMotDePasse(env.ADMIN_PASSWORD),
      ],
    );
    log(`  ✓ compte admin ${env.ADMIN_EMAIL}`);
  } else {
    log('  ! pas de compte admin : renseigne ADMIN_EMAIL et ADMIN_PASSWORD dans backend/.env');
  }

  // Compte étudiant de démonstration : jamais en production.
  if (!estProduction && env.DEMO_ETUDIANT_EMAIL && env.DEMO_ETUDIANT_PASSWORD) {
    await client.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ('Étudiant', 'Démo', $1, $2, 'student')
       ON CONFLICT (email) DO NOTHING`,
      [env.DEMO_ETUDIANT_EMAIL.toLowerCase(), await hacherMotDePasse(env.DEMO_ETUDIANT_PASSWORD)],
    );
    log(`  ✓ compte de démonstration ${env.DEMO_ETUDIANT_EMAIL}`);
  }
}

/** Le contenu a-t-il déjà été chargé ? */
export async function contenuPresent(client: pg.ClientBase): Promise<boolean> {
  const { rows } = await client.query<{ n: number }>('SELECT count(*)::int AS n FROM domaine');
  return (rows[0]?.n ?? 0) > 0;
}
