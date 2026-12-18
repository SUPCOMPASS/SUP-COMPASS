import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { valider } from '../../middlewares/valider.js';
import {
  detail,
  ecole,
  ecoles,
  liste,
  listeSousDomaines,
  metiers,
  parcours,
  programmes,
} from './contenu.controller.js';
import { TRIS } from './contenu.service.js';

/** /api : contenu public en lecture (domaines, métiers, écoles, quiz…). */
export const contenuRoutes = Router();

/** Le contenu change peu : le navigateur peut le garder 1 minute. */
const cache: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60');
  next();
};
contenuRoutes.use(cache);

const id = valider({ params: z.object({ id: z.string().min(1).max(60) }) });
const texte = z.string().trim().min(1).max(60).optional();
const typeProgramme = z.enum(['DD', 'MND']).optional();

// ---------------------------------------------------------------- domaines, combinaisons, options
contenuRoutes.get('/domaines', liste('domaines'));
contenuRoutes.get('/domaines/:id', id, detail('domaines', 'Domaine'));
contenuRoutes.get('/combinaisons', liste('combinaisons'));
contenuRoutes.get('/combinaisons/:id', id, detail('combinaisons', 'Combinaison'));
contenuRoutes.get('/options', liste('options'));
contenuRoutes.get('/options/:id', id, detail('options', 'Option'));
contenuRoutes.get(
  '/sous-domaines',
  valider({ query: z.object({ domaine: texte }) }),
  listeSousDomaines,
);

// ---------------------------------------------------------------- métiers (filtres et tri)
contenuRoutes.get(
  '/metiers',
  valider({
    query: z.object({
      domaine: texte,
      sousDomaine: texte,
      acces: z.enum(['junior', 'expérimenté', 'doctorat']).optional(),
      secteur: texte,
      debutants: z.enum(['faible', 'moyen', 'fort']).optional(),
      tri: z.enum(TRIS).optional(),
    }),
  }),
  metiers,
);
contenuRoutes.get('/metiers/:id', id, detail('metiers', 'Métier'));

// ---------------------------------------------------------------- écoles et programmes
contenuRoutes.get(
  '/ecoles',
  valider({ query: z.object({ type: typeProgramme, domaine: texte }) }),
  ecoles,
);
contenuRoutes.get('/ecoles/:id', id, ecole);
contenuRoutes.get(
  '/programmes',
  valider({
    query: z.object({
      ecole: texte,
      type: typeProgramme,
      stage: z.enum(['obligatoire', 'facultatif']).optional(),
    }),
  }),
  programmes,
);
contenuRoutes.get('/programmes/:id', id, detail('programmes', 'Programme'));

// ---------------------------------------------------------------- Atlas, quiz, plan d'études, référentiels
for (const cle of [
  'criteres',
  'ambitions',
  'quiz',
  'glossaire',
  'regions',
  'secteurs',
  'parametres',
  'ues',
  'ees',
  'sources',
] as const) {
  contenuRoutes.get(`/${cle}`, liste(cle));
}
contenuRoutes.get('/parcours', valider({ query: z.object({ cible: texte }) }), parcours);

// ---------------------------------------------------------------- règlement commun des mobilités
contenuRoutes.get('/mobilite/regles', liste('mobilite'));
