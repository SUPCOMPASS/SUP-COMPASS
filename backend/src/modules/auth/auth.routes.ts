import { Router } from 'express';
import { z } from 'zod';
import { authentifier, utilisateur } from '../../middlewares/auth.js';
import { valider } from '../../middlewares/valider.js';
import {
  changerMotDePasse,
  connecter,
  inscrire,
  supprimerCompte,
} from './auth.service.js';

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
  async (_req, res) => {
    res.status(201).json(await inscrire(res.locals['body']));
  },
);

authRoutes.post(
  '/connexion',
  valider({ body: z.object({ email, motDePasse: z.string({ error: 'Le mot de passe est obligatoire.' }) }) }),
  async (_req, res) => {
    const { email: e, motDePasse: mdp } = res.locals['body'];
    res.json(await connecter(e, mdp));
  },
);

// Réponse identique que le compte existe ou non (aucun e-mail n'est envoyé pour l'instant).
authRoutes.post('/mot-de-passe-oublie', valider({ body: z.object({ email }) }), (_req, res) => {
  res.status(202).json({ message: 'Si un compte existe, un lien de réinitialisation a été envoyé.' });
});

authRoutes.get('/moi', authentifier, (req, res) => {
  res.json(utilisateur(req));
});

authRoutes.patch(
  '/moi/mot-de-passe',
  authentifier,
  valider({ body: z.object({ motDePasse }) }),
  async (req, res) => {
    await changerMotDePasse(utilisateur(req).id, res.locals['body'].motDePasse);
    res.status(204).end();
  },
);

authRoutes.delete('/moi', authentifier, async (req, res) => {
  await supprimerCompte(utilisateur(req).id);
  res.status(204).end();
});
