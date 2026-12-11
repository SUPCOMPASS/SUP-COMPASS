import type { RequestHandler } from 'express';
import { z } from 'zod';
import { requeteInvalide } from '../utils/http-error.js';

// Messages d'erreur de validation par défaut en français.
z.config(z.locales.fr());

type Schemas = { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType };

/**
 * Vérifie le corps, la query string et les paramètres d'URL avec zod.
 * En cas d'erreur : 400 { erreur: 'VALIDATION', message, details: [{ champ, message }] }.
 * Les valeurs validées (et converties) sont rangées dans `res.locals.body/query/params`.
 */
export function valider(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    for (const partie of ['params', 'query', 'body'] as const) {
      const schema = schemas[partie];
      if (!schema) continue;
      const resultat = schema.safeParse(req[partie] ?? {});
      if (!resultat.success) {
        const details = resultat.error.issues.map((i) => ({
          champ: i.path.join('.') || partie,
          message: i.message,
        }));
        next(requeteInvalide(details[0]?.message ?? 'Données invalides.', details));
        return;
      }
      res.locals[partie] = resultat.data;
    }
    next();
  };
}
