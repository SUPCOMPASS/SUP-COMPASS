import { pool } from '../../config/database.js';

/** Messages du formulaire de contact (table `message`). */

const COLONNES = `id::text, nom, email, message, envoye_le AS "envoyeLe", lu`;

export interface NouveauMessage {
  nom: string;
  email: string;
  message: string;
}

/** Enregistre un message envoyé depuis la page Contact. */
export async function enregistrerMessage({ nom, email, message }: NouveauMessage) {
  const { rows } = await pool.query(
    `INSERT INTO message (nom, email, message) VALUES ($1, $2, $3)
       RETURNING id::text, envoye_le AS "envoyeLe"`,
    [nom, email, message],
  );
  return rows[0];
}

/** Tous les messages, du plus récent au plus ancien (espace admin). */
export async function listerMessages() {
  const { rows } = await pool.query(`SELECT ${COLONNES} FROM message ORDER BY envoye_le DESC`);
  return rows;
}

/** Marque un message comme lu ou non lu ; undefined s'il n'existe pas. */
export async function marquerLu(id: string, lu: boolean) {
  const { rows } = await pool.query(
    `UPDATE message SET lu = $2 WHERE id = $1 RETURNING ${COLONNES}`,
    [id, lu],
  );
  return rows[0];
}

/** Supprime un message ; false s'il n'existait pas. */
export async function supprimerMessage(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM message WHERE id = $1', [id]);
  return Boolean(rowCount);
}
