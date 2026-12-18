import { Router } from 'express';
import { z } from 'zod';
import { authentifier } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';
import {
  connexion,
  inscription,
  moi,
  motDePasseOublie,
  nouveauMotDePasse,
  suppressionCompte,
} from './auth.controller.js';

const email = z
  .string({ error: 'L’e-mail est obligatoire.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Adresse e-mail invalide.' }));
const motDePasse = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(8, { error: 'Le mot de passe doit contenir au moins 8 caractères.' })
  .max(128, { error: 'Le mot de passe est trop long.' });
const nomPropre = (champ: string) =>
  z
    .string({ error: `Le ${champ} est obligatoire.` })
    .trim()
    .min(1, { error: `Le ${champ} est obligatoire.` })
    .max(100, { error: `Le ${champ} est trop long.` });

/** /api/auth : inscription, connexion et gestion du compte. */
export const authRoutes = Router();

authRoutes.post(
  '/inscription',
  valider({
    body: z.object({ prenom: nomPropre('prénom'), nom: nomPropre('nom'), email, motDePasse }),
  }),
  inscription,
);
authRoutes.post(
  '/connexion',
  valider({
    body: z.object({ email, motDePasse: z.string({ error: 'Le mot de passe est obligatoire.' }) }),
  }),
  connexion,
);
authRoutes.post('/mot-de-passe-oublie', valider({ body: z.object({ email }) }), motDePasseOublie);
authRoutes.get('/moi', authentifier, moi);
authRoutes.patch(
  '/moi/mot-de-passe',
  authentifier,
  valider({ body: z.object({ motDePasse }) }),
  nouveauMotDePasse,
);
authRoutes.delete('/moi', authentifier, suppressionCompte);
