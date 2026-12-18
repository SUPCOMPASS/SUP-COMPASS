import type { ErrorRequestHandler, RequestHandler } from 'express';
import { estProduction } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';

/** Route inconnue → 404 JSON (jamais la page HTML d'Express). */
export const routeInconnue: RequestHandler = (req, res) => {
  res
    .status(404)
    .json({ erreur: 'ROUTE_INCONNUE', message: `Route inconnue : ${req.method} ${req.path}` });
};

/** Codes d'erreur PostgreSQL traduits en réponses compréhensibles. */
const ERREURS_PG: Record<string, { status: number; erreur: string; message: string }> = {
  '23505': { status: 409, erreur: 'CONFLIT', message: 'Cet élément existe déjà.' },
  '23503': {
    status: 409,
    erreur: 'CONFLIT',
    message: 'Cet élément est lié à d’autres données (référence manquante ou encore utilisée).',
  },
  '23514': {
    status: 400,
    erreur: 'VALIDATION',
    message: 'Une valeur ne respecte pas les règles de la base.',
  },
  '23502': { status: 400, erreur: 'VALIDATION', message: 'Un champ obligatoire est manquant.' },
  '22P02': { status: 400, erreur: 'VALIDATION', message: 'Une valeur a un format invalide.' },
  '22001': { status: 400, erreur: 'VALIDATION', message: 'Un texte est trop long.' },
  '57014': {
    status: 503,
    erreur: 'BASE_LENTE',
    message: 'La base de données a mis trop de temps à répondre.',
  },
};

const CONNEXION_IMPOSSIBLE = ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', '57P01', '57P03'];

/**
 * Gestionnaire d'erreurs unique : toutes les erreurs deviennent { erreur, message } avec le bon code HTTP.
 * Les détails techniques ne sont jamais envoyés au client en production.
 */
export const gestionErreurs: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({
      erreur: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  // JSON mal formé ou trop gros (body-parser d'Express).
  if (error?.type === 'entity.parse.failed') {
    res
      .status(400)
      .json({ erreur: 'VALIDATION', message: 'Le corps de la requête n’est pas un JSON valide.' });
    return;
  }
  if (error?.type === 'entity.too.large') {
    res
      .status(413)
      .json({ erreur: 'TROP_GROS', message: 'Les données envoyées sont trop volumineuses.' });
    return;
  }

  const code = typeof error?.code === 'string' ? error.code : '';
  const pg = ERREURS_PG[code];
  if (pg) {
    res.status(pg.status).json({ erreur: pg.erreur, message: pg.message });
    return;
  }
  if (CONNEXION_IMPOSSIBLE.includes(code)) {
    res
      .status(503)
      .json({ erreur: 'BASE_INDISPONIBLE', message: 'La base de données est indisponible.' });
    return;
  }

  console.error('Erreur non gérée :', error);
  res.status(500).json({
    erreur: 'ERREUR_SERVEUR',
    message: 'Une erreur interne est survenue.',
    ...(estProduction ? {} : { details: String(error?.message ?? error) }),
  });
};
