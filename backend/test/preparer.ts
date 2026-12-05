/**
 * Préparation des tests : à importer en PREMIER dans chaque fichier de test.
 * Les tests utilisent la base TEST_DATABASE_URL (jamais la base de développement),
 * remise à zéro au lancement : migrations + contenu de référence + comptes.
 */
import dotenv from 'dotenv';

dotenv.config({ quiet: true });
if (!process.env['TEST_DATABASE_URL']) {
  throw new Error('TEST_DATABASE_URL manquant dans backend/.env (voir .env.example).');
}
process.env['DATABASE_URL'] = process.env['TEST_DATABASE_URL'];
process.env['NODE_ENV'] = 'test';

const pg = (await import('pg')).default;
const { executer } = await import('../src/db/cli.js');

const client = new pg.Client({ connectionString: process.env['DATABASE_URL'] });
await client.connect();
const log = console.info;
console.info = () => undefined; // messages du seed masqués pendant les tests
try {
  await executer('reset', client);
} finally {
  console.info = log;
  await client.end();
}
