/**
 * Commandes de la base (lancées depuis la racine ou depuis backend/) :
 *
 *   npm run db:migrate   applique les migrations manquantes (dev et production)
 *   npm run db:seed      (re)charge le contenu de référence + compte admin ; garde les données des utilisateurs
 *   npm run db:setup     migrate, puis seed seulement si la base est vide (utilisé par npm run dev)
 *   npm run db:reset     efface TOUT et recrée la base (développement uniquement)
 */
import pg from 'pg';
import { env, estProduction } from '../config/env.js';
import { migrer } from './migrations.js';
import { contenuPresent, seedComptes, seedContenu } from './seed.js';

/** Nom de la base visée, sans le mot de passe (pour les messages). */
function cible(): string {
  try {
    const url = new URL(env.DATABASE_URL);
    return `${url.hostname}:${url.port || 5432}${url.pathname}`;
  } catch {
    return '(DATABASE_URL)';
  }
}

export async function executer(commande: string, client: pg.ClientBase): Promise<void> {
  switch (commande) {
    case 'migrate': {
      const n = await migrer(client);
      console.info(
        n ? `${n} migration(s) appliquée(s).` : 'Base à jour, aucune migration à appliquer.',
      );
      return;
    }
    case 'seed':
      await migrer(client);
      await seedContenu(client);
      await seedComptes(client);
      return;
    case 'setup':
      await migrer(client);
      if (await contenuPresent(client)) {
        console.info('  contenu déjà présent (npm run db:seed pour le recharger)');
      } else {
        await seedContenu(client);
      }
      await seedComptes(client);
      return;
    case 'reset':
      if (estProduction)
        throw new Error('db:reset est interdit en production (NODE_ENV=production).');
      await client.query('DROP SCHEMA public CASCADE');
      await client.query('CREATE SCHEMA public');
      console.info('  ✓ base vidée');
      await migrer(client);
      await seedContenu(client);
      await seedComptes(client);
      return;
    default:
      throw new Error(`Commande inconnue : ${commande} (migrate, seed, setup, reset)`);
  }
}

async function main(): Promise<void> {
  const commande = process.argv[2] ?? '';
  console.info(`db:${commande} → ${cible()} (${env.NODE_ENV})`);
  const client = new pg.Client({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
  });
  try {
    await client.connect();
  } catch (error) {
    throw new Error(
      `Connexion impossible à ${cible()} : ${(error as Error).message}\n` +
        'En développement, la base se lance avec « npm run db:up » (Docker Desktop doit être démarré).',
    );
  }
  try {
    await executer(commande, client);
  } finally {
    await client.end();
  }
}

if (process.argv[1]?.match(/cli\.(ts|js)$/)) {
  main().catch((error: unknown) => {
    console.error(`\n✗ ${(error as Error).message}`);
    process.exit(1);
  });
}
