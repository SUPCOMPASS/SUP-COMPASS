import 'dotenv/config';
import { z } from 'zod';

/**
 * Configuration lue dans les variables d'environnement (fichier backend/.env en développement,
 * variables de l'hébergeur en production). Vérifiée une seule fois au démarrage :
 * une valeur manquante ou invalide arrête le serveur avec un message clair.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL est obligatoire (voir backend/.env.example).'),
  /** true pour une base hébergée qui impose SSL. */
  DATABASE_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères.'),
  JWT_EXPIRES_IN: z.string().default('1d'),

  /** Origines autorisées à appeler l'API (séparées par des virgules). */
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:4200')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),

  /** Compte administrateur créé ou mis à jour par `npm run db:seed`. */
  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD: z
    .string()
    .min(12, 'ADMIN_PASSWORD doit contenir au moins 12 caractères.')
    .optional(),
  ADMIN_PRENOM: z.string().default('Admin'),
  ADMIN_NOM: z.string().default("SUP'COMPASS"),

  /** Compte étudiant de démonstration (développement uniquement). */
  DEMO_ETUDIANT_EMAIL: z.email().optional(),
  DEMO_ETUDIANT_PASSWORD: z.string().min(8).optional(),
});

export type Env = z.infer<typeof schema>;

function lireEnv(): Env {
  const resultat = schema.safeParse(process.env);
  if (!resultat.success) {
    const details = resultat.error.issues
      .map((i) => `  - ${i.path.join('.')} : ${i.message}`)
      .join('\n');
    throw new Error(`Configuration invalide (backend/.env) :\n${details}`);
  }
  return resultat.data;
}

export const env = lireEnv();
export const estProduction = env.NODE_ENV === 'production';
