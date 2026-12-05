import pg from 'pg';
import { env } from './env.js';

/**
 * Pool de connexions PostgreSQL partagé par toute l'API.
 * Un pool réutilise quelques connexions ouvertes au lieu d'en ouvrir une par requête.
 */
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
  max: 10,
  // Une requête bloquée ne doit jamais bloquer le site : PostgreSQL l'interrompt après 10 s.
  statement_timeout: 10_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (error: Error) => {
  console.error('Erreur inattendue du pool PostgreSQL :', error.message);
});

/**
 * Les colonnes NUMERIC et BIGINT arrivent en texte par défaut : on convertit les NUMERIC en nombres
 * (petites valeurs : notes, coefficients). Les tableaux NUMERIC[] sont convertis en SQL (`::float8[]`).
 */
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (v) => Number(v));

export async function verifierBase(): Promise<void> {
  await pool.query('SELECT 1');
}

/**
 * Exécute `travail` dans une transaction : tout est validé ensemble, ou rien en cas d'erreur.
 */
export async function transaction<T>(travail: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultat = await travail(client);
    await client.query('COMMIT');
    return resultat;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
