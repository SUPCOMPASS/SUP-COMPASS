import type { RequestHandler } from 'express';
import { utilisateur } from '../../middlewares/auth.js';
import { changerMotDePasse, connecter, inscrire, supprimerCompte } from './auth.service.js';

/** POST /api/auth/inscription */
export const inscription: RequestHandler = async (_req, res) => {
  res.status(201).json(await inscrire(res.locals['body']));
};

/** POST /api/auth/connexion */
export const connexion: RequestHandler = async (_req, res) => {
  const { email, motDePasse } = res.locals['body'];
  res.json(await connecter(email, motDePasse));
};

/** POST /api/auth/mot-de-passe-oublie : réponse identique que le compte existe ou non (aucun e-mail n'est envoyé pour l'instant). */
export const motDePasseOublie: RequestHandler = (_req, res) => {
  res
    .status(202)
    .json({ message: 'Si un compte existe, un lien de réinitialisation a été envoyé.' });
};

/** GET /api/auth/moi */
export const moi: RequestHandler = (req, res) => {
  res.json(utilisateur(req));
};

/** PATCH /api/auth/moi/mot-de-passe */
export const nouveauMotDePasse: RequestHandler = async (req, res) => {
  await changerMotDePasse(utilisateur(req).id, res.locals['body'].motDePasse);
  res.status(204).end();
};

/** DELETE /api/auth/moi */
export const suppressionCompte: RequestHandler = async (req, res) => {
  await supprimerCompte(utilisateur(req).id);
  res.status(204).end();
};
