import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type pg from 'pg';
import { DOSSIER_DATABASE } from './chemins.js';

const DOSSIER = path.join(DOSSIER_DATABASE, 'migrations');
/** Verrou PostgreSQL : deux `db:migrate` lancés en même temps ne s'exécutent jamais ensemble. */
const VERROU = 724_001;

type Migration = { version: string; nom: string; fichier: string; sql: string; somme: string };

/** Les fins de ligne (CRLF sous Windows, LF ailleurs) ne doivent pas changer la somme de contrôle. */
const normaliser = (sql: string) => sql.replace(/\r\n/g, '\n');
const sommeDe = (sql: string) => createHash('sha256').update(normaliser(sql)).digest('hex');

async function lireMigrations(): Promise<Migration[]> {
  const fichiers = (await readdir(DOSSIER)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();
  return Promise.all(
    fichiers.map(async (fichier) => {
      const sql = await readFile(path.join(DOSSIER, fichier), 'utf8');
      return {
        version: fichier.slice(0, 3),
        nom: fichier.slice(4, -4),
        fichier,
        sql,
        somme: sommeDe(sql),
      };
    }),
  );
}

/** Migration qui met à jour le contenu de référence (ex. 004_maj_metiers_v41.sql), rejouée aussi par le seed. */
export const MISE_A_JOUR_CONTENU = /^\d{3}_maj_.+\.sql$/;

async function contenuCharge(client: pg.ClientBase): Promise<boolean> {
  const { rows } = await client.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM domaine', // table créée par 002, toujours avant une mise à jour du contenu
  );
  return (rows[0]?.n ?? 0) > 0;
}

/** Le fichier gère-t-il lui-même sa transaction (BEGIN; … COMMIT;) ? */
const aSaTransaction = (sql: string) => /^\s*BEGIN\s*;/im.test(sql);

/**
 * Applique, dans l'ordre, les migrations de database/migrations qui ne l'ont pas encore été.
 * Chaque migration appliquée est notée dans la table schema_migrations (version, nom, somme de contrôle).
 * Une migration déjà appliquée puis modifiée est refusée : on n'édite jamais une migration publiée,
 * on en ajoute une nouvelle.
 */
export async function migrer(client: pg.ClientBase, log = console.info): Promise<number> {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version       VARCHAR(3) PRIMARY KEY,
    nom           TEXT NOT NULL,
    somme         CHAR(64) NOT NULL,
    appliquee_le  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  await client.query('SELECT pg_advisory_lock($1)', [VERROU]);
  try {
    const { rows } = await client.query<{ version: string; somme: string }>(
      'SELECT version, somme FROM schema_migrations',
    );
    const appliquees = new Map(rows.map((r) => [r.version, r.somme]));
    let nombre = 0;

    for (const m of await lireMigrations()) {
      const somme = appliquees.get(m.version);
      if (somme !== undefined) {
        if (somme !== m.somme) {
          throw new Error(
            `La migration ${m.fichier} a été modifiée après avoir été appliquée. ` +
              'Crée une nouvelle migration au lieu de modifier celle-ci.',
          );
        }
        continue;
      }
      const noter = {
        text: 'INSERT INTO schema_migrations (version, nom, somme) VALUES ($1, $2, $3)',
        values: [m.version, m.nom, m.somme],
      };
      if (MISE_A_JOUR_CONTENU.test(m.fichier) && !(await contenuCharge(client))) {
        // Base sans contenu : rien à mettre à jour, le seed rejouera cette mise à jour après le contenu.
        await client.query(noter);
        log(`  ✓ migration ${m.fichier} (base vide : appliquée par le seed)`);
        nombre++;
        continue;
      }
      if (aSaTransaction(m.sql)) {
        await client.query(m.sql);
        await client.query(noter);
      } else {
        await client.query('BEGIN');
        try {
          await client.query(m.sql);
          await client.query(noter);
          await client.query('COMMIT');
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        }
      }
      log(`  ✓ migration ${m.fichier}`);
      nombre++;
    }
    return nombre;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [VERROU]);
  }
}
