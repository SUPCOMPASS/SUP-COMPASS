/**
 * Erreur métier renvoyée au client sous la forme { erreur, message }.
 * `erreur` est un code stable (utilisable par le front), `message` une phrase lisible en français.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const introuvable = (message = 'Élément introuvable.') =>
  new HttpError(404, 'INTROUVABLE', message);

export const nonAuthentifie = (message = 'Connexion requise.') =>
  new HttpError(401, 'NON_AUTHENTIFIE', message);

export const interdit = (message = 'Action réservée aux administrateurs.') =>
  new HttpError(403, 'INTERDIT', message);

export const conflit = (message: string) => new HttpError(409, 'CONFLIT', message);

export const requeteInvalide = (message: string, details?: unknown) =>
  new HttpError(400, 'VALIDATION', message, details);
