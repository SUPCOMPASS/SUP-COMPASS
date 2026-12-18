import { pool } from '../../config/database.js';
import { introuvable } from '../../utils/http-error.js';

/** Données personnelles de l'utilisateur connecté : domaines favoris et résultats de l'Atlas. */

// ---------------------------------------------------------------- favoris (domaines)
const SELECT_FAVORI = `SELECT id::text, domaine_id AS "domaineId", cree_le AS "creeLe" FROM favori`;

export async function listerFavoris(userId: string) {
  const { rows } = await pool.query(`${SELECT_FAVORI} WHERE user_id = $1 ORDER BY cree_le`, [
    userId,
  ]);
  return rows;
}

/** Ajoute un domaine aux favoris (sans doublon). Erreur 404 si le domaine n'existe pas. */
export async function ajouterFavori(userId: string, domaineId: string) {
  const existe = await pool.query('SELECT 1 FROM domaine WHERE id = $1', [domaineId]);
  if (!existe.rowCount) throw introuvable('Domaine introuvable.');
  // Ajouter deux fois le même favori ne crée pas de doublon.
  const { rows } = await pool.query(
    `INSERT INTO favori (user_id, domaine_id) VALUES ($1, $2)
       ON CONFLICT (user_id, domaine_id) DO UPDATE SET domaine_id = EXCLUDED.domaine_id
       RETURNING id::text, domaine_id AS "domaineId", cree_le AS "creeLe"`,
    [userId, domaineId],
  );
  return rows[0];
}

/** Retire un favori ; false s'il n'y était pas. */
export async function retirerFavori(userId: string, domaineId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM favori WHERE user_id = $1 AND domaine_id = $2',
    [userId, domaineId],
  );
  return Boolean(rowCount);
}

// ---------------------------------------------------------------- résultats de l'Atlas
export interface ResultatAtlas {
  notes: number[];
  ambitions: number[] | null;
  resultat: string | null;
  classement: { domaineId: string; match: number }[];
}

const SELECT_RESULTAT = `SELECT id::text, cree_le AS date, notes::float8[] AS notes, ambitions::float8[] AS ambitions,
                                resultat, classement FROM resultat_quiz`;

export async function listerResultats(userId: string) {
  const { rows } = await pool.query(`${SELECT_RESULTAT} WHERE user_id = $1 ORDER BY cree_le DESC`, [
    userId,
  ]);
  return rows;
}

export async function enregistrerResultat(userId: string, r: ResultatAtlas) {
  // Notes gardées avec une décimale.
  const arrondi = (v: number[] | null) => v?.map((x) => Math.round(x * 10) / 10) ?? null;
  const { rows } = await pool.query(
    `INSERT INTO resultat_quiz (user_id, notes, ambitions, resultat, classement)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id::text, cree_le AS date, notes::float8[] AS notes, ambitions::float8[] AS ambitions,
               resultat, classement`,
    [userId, arrondi(r.notes), arrondi(r.ambitions), r.resultat, JSON.stringify(r.classement)],
  );
  return rows[0];
}

/** Supprime un résultat de l'utilisateur ; false s'il n'existe pas (ou appartient à un autre). */
export async function supprimerResultat(userId: string, id: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    'DELETE FROM resultat_quiz WHERE id = $1 AND user_id = $2',
    [id, userId],
  );
  return Boolean(rowCount);
}
