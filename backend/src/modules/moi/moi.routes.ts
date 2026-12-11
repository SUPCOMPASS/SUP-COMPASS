import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../config/database.js';
import { introuvable } from '../../utils/http-error.js';
import { authentifier, utilisateur } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';

/** /api/moi : données de l'utilisateur connecté (chacun ne voit et ne modifie que les siennes). */
export const moiRoutes = Router();
moiRoutes.use(authentifier);

// ---------------------------------------------------------------- favoris (domaines)
const SELECT_FAVORI = `SELECT id::text, domaine_id AS "domaineId", cree_le AS "creeLe" FROM favori`;

moiRoutes.get('/favoris', async (req, res) => {
  const { rows } = await pool.query(`${SELECT_FAVORI} WHERE user_id = $1 ORDER BY cree_le`, [
    utilisateur(req).id,
  ]);
  res.json(rows);
});

moiRoutes.post(
  '/favoris',
  valider({ body: z.object({ domaineId: z.string({ error: 'Le domaine est obligatoire.' }).min(1).max(8) }) }),
  async (req, res) => {
    const { domaineId } = res.locals['body'];
    const existe = await pool.query('SELECT 1 FROM domaine WHERE id = $1', [domaineId]);
    if (!existe.rowCount) throw introuvable('Domaine introuvable.');
    // Ajouter deux fois le même favori ne crée pas de doublon.
    const { rows } = await pool.query(
      `INSERT INTO favori (user_id, domaine_id) VALUES ($1, $2)
       ON CONFLICT (user_id, domaine_id) DO UPDATE SET domaine_id = EXCLUDED.domaine_id
       RETURNING id::text, domaine_id AS "domaineId", cree_le AS "creeLe"`,
      [utilisateur(req).id, domaineId],
    );
    res.status(201).json(rows[0]);
  },
);

moiRoutes.delete(
  '/favoris/:domaineId',
  valider({ params: z.object({ domaineId: z.string().min(1).max(8) }) }),
  async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM favori WHERE user_id = $1 AND domaine_id = $2', [
      utilisateur(req).id,
      res.locals['params'].domaineId,
    ]);
    if (!rowCount) throw introuvable('Ce domaine n’est pas dans tes favoris.');
    res.status(204).end();
  },
);

// ---------------------------------------------------------------- résultats de l'Atlas
const note = z.number({ error: 'Chaque note doit être un nombre.' }).min(0).max(5);
const resultat = z.object({
  notes: z.array(note).length(8, { error: 'Il faut 8 notes de compétences.' }),
  ambitions: z.array(note).length(11, { error: 'Il faut 11 notes d’ambitions.' }).nullable().default(null),
  resultat: z.string().max(20).nullable().default(null),
  classement: z
    .array(z.object({ domaineId: z.string().max(8), match: z.number().min(0).max(100) }))
    .max(11)
    .default([]),
});

const SELECT_RESULTAT = `SELECT id::text, cree_le AS date, notes::float8[] AS notes, ambitions::float8[] AS ambitions,
                                resultat, classement FROM resultat_quiz`;

moiRoutes.get('/resultats', async (req, res) => {
  const { rows } = await pool.query(`${SELECT_RESULTAT} WHERE user_id = $1 ORDER BY cree_le DESC`, [
    utilisateur(req).id,
  ]);
  res.json(rows);
});

moiRoutes.post('/resultats', valider({ body: resultat }), async (req, res) => {
  const r = res.locals['body'] as z.infer<typeof resultat>;
  // Notes gardées avec une décimale.
  const arrondi = (v: number[] | null) => v?.map((x) => Math.round(x * 10) / 10) ?? null;
  const { rows } = await pool.query(
    `INSERT INTO resultat_quiz (user_id, notes, ambitions, resultat, classement)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id::text, cree_le AS date, notes::float8[] AS notes, ambitions::float8[] AS ambitions,
               resultat, classement`,
    [utilisateur(req).id, arrondi(r.notes), arrondi(r.ambitions), r.resultat, JSON.stringify(r.classement)],
  );
  res.status(201).json(rows[0]);
});

moiRoutes.delete(
  '/resultats/:id',
  valider({ params: z.object({ id: z.string().regex(/^\d+$/, { error: 'Identifiant invalide.' }) }) }),
  async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM resultat_quiz WHERE id = $1 AND user_id = $2', [
      res.locals['params'].id,
      utilisateur(req).id,
    ]);
    if (!rowCount) throw introuvable('Résultat introuvable.');
    res.status(204).end();
  },
);
