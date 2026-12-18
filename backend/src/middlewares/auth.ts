import type { RequestHandler } from 'express';
import { interdit, nonAuthentifie } from '../utils/http-error.js';
import { utilisateurDuJeton, type Utilisateur } from '../modules/auth/auth.service.js';

/**
 * Contrôle d'accès : connexion par jeton (en-tête « Authorization: Bearer … ») et réservation aux
 * administrateurs. Le jeton voyage avec chaque requête, l'API ne garde donc aucune session en mémoire.
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Utilisateur connecté (rempli par `authentifier`). */
      user?: Utilisateur;
    }
  }
}

/** Exige un jeton valide « Authorization: Bearer … » ; sinon 401. */
export const authentifier: RequestHandler = async (req, _res, next) => {
  const match = /^Bearer (.+)$/.exec(req.get('Authorization') ?? '');
  if (!match?.[1]) return next(nonAuthentifie());
  try {
    req.user = await utilisateurDuJeton(match[1]);
    next();
  } catch (error) {
    next(error);
  }
};

/** À placer après `authentifier` : réserve la route aux administrateurs (sinon 403). */
export const exigerAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(interdit());
  next();
};

/** Utilisateur connecté (à n'utiliser qu'après `authentifier`). */
export function utilisateur(req: Express.Request): Utilisateur {
  if (!req.user) throw nonAuthentifie();
  return req.user;
}
