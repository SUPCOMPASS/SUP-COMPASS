import type { RequestHandler } from 'express';
import { utilisateur } from '../../middlewares/auth.js';
import { introuvable } from '../../utils/http-error.js';
import {
  ajouterFavori,
  enregistrerResultat,
  listerFavoris,
  listerResultats,
  retirerFavori,
  supprimerResultat,
} from './moi.service.js';

/** GET /api/moi/favoris */
export const favoris: RequestHandler = async (req, res) => {
  res.json(await listerFavoris(utilisateur(req).id));
};

/** POST /api/moi/favoris */
export const ajouterUnFavori: RequestHandler = async (req, res) => {
  res.status(201).json(await ajouterFavori(utilisateur(req).id, res.locals['body'].domaineId));
};

/** DELETE /api/moi/favoris/:domaineId */
export const retirerUnFavori: RequestHandler = async (req, res) => {
  if (!(await retirerFavori(utilisateur(req).id, res.locals['params'].domaineId))) {
    throw introuvable('Ce domaine n’est pas dans tes favoris.');
  }
  res.status(204).end();
};

/** GET /api/moi/resultats */
export const resultats: RequestHandler = async (req, res) => {
  res.json(await listerResultats(utilisateur(req).id));
};

/** POST /api/moi/resultats */
export const enregistrerUnResultat: RequestHandler = async (req, res) => {
  res.status(201).json(await enregistrerResultat(utilisateur(req).id, res.locals['body']));
};

/** DELETE /api/moi/resultats/:id */
export const supprimerUnResultat: RequestHandler = async (req, res) => {
  if (!(await supprimerResultat(utilisateur(req).id, res.locals['params'].id))) {
    throw introuvable('Résultat introuvable.');
  }
  res.status(204).end();
};
