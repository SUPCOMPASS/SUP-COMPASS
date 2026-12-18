import { Router } from 'express';
import { z } from 'zod';
import { authentifier } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';
import {
  ajouterUnFavori,
  enregistrerUnResultat,
  favoris,
  resultats,
  retirerUnFavori,
  supprimerUnResultat,
} from './moi.controller.js';

/** /api/moi : données de l'utilisateur connecté (chacun ne voit et ne modifie que les siennes). */
export const moiRoutes = Router();
moiRoutes.use(authentifier);

// ---------------------------------------------------------------- favoris (domaines)
moiRoutes.get('/favoris', favoris);
moiRoutes.post(
  '/favoris',
  valider({
    body: z.object({ domaineId: z.string({ error: 'Le domaine est obligatoire.' }).min(1).max(8) }),
  }),
  ajouterUnFavori,
);
moiRoutes.delete(
  '/favoris/:domaineId',
  valider({ params: z.object({ domaineId: z.string().min(1).max(8) }) }),
  retirerUnFavori,
);

// ---------------------------------------------------------------- résultats de l'Atlas
const note = z.number({ error: 'Chaque note doit être un nombre.' }).min(0).max(5);
const resultat = z.object({
  notes: z.array(note).length(8, { error: 'Il faut 8 notes de compétences.' }),
  ambitions: z
    .array(note)
    .length(11, { error: 'Il faut 11 notes d’ambitions.' })
    .nullable()
    .default(null),
  resultat: z.string().max(20).nullable().default(null),
  classement: z
    .array(z.object({ domaineId: z.string().max(8), match: z.number().min(0).max(100) }))
    .max(11)
    .default([]),
});

moiRoutes.get('/resultats', resultats);
moiRoutes.post('/resultats', valider({ body: resultat }), enregistrerUnResultat);
moiRoutes.delete(
  '/resultats/:id',
  valider({
    params: z.object({ id: z.string().regex(/^\d+$/, { error: 'Identifiant invalide.' }) }),
  }),
  supprimerUnResultat,
);
