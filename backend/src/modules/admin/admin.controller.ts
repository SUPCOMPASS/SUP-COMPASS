import type { RequestHandler } from 'express';
import { introuvable } from '../../utils/http-error.js';
import { listerMessages, marquerLu, supprimerMessage } from '../messages/messages.service.js';
import type { Ressource } from './admin.ressources.js';
import { creer, modifier, supprimer } from './admin.service.js';

// ---------------------------------------------------------------- CRUD du contenu
/** POST /api/admin/<ressource> */
export const creation =
  (ressource: Ressource): RequestHandler =>
  async (_req, res) => {
    const { id, ...data } = res.locals['body'];
    res.status(201).json(await creer(ressource, id, data));
  };

/** PUT /api/admin/<ressource>/:id */
export const modification =
  (ressource: Ressource): RequestHandler =>
  async (_req, res) => {
    res.json(await modifier(ressource, res.locals['params'].id, res.locals['body']));
  };

/** DELETE /api/admin/<ressource>/:id */
export const suppression =
  (ressource: Ressource): RequestHandler =>
  async (_req, res) => {
    await supprimer(ressource, res.locals['params'].id);
    res.status(204).end();
  };

// ---------------------------------------------------------------- messages du formulaire de contact
/** GET /api/admin/messages */
export const messages: RequestHandler = async (_req, res) => {
  res.json(await listerMessages());
};

/** PATCH /api/admin/messages/:id */
export const marquerMessage: RequestHandler = async (_req, res) => {
  const message = await marquerLu(res.locals['params'].id, res.locals['body'].lu);
  if (!message) throw introuvable('Message introuvable.');
  res.json(message);
};

/** DELETE /api/admin/messages/:id */
export const supprimerUnMessage: RequestHandler = async (_req, res) => {
  if (!(await supprimerMessage(res.locals['params'].id))) throw introuvable('Message introuvable.');
  res.status(204).end();
};
