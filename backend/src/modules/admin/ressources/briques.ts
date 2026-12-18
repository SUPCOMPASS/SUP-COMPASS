/** Briques communes aux ressources de l'admin : type Ressource, validation des champs, suppression et contrôle des mises à jour. */
import type pg from 'pg';
import { z } from 'zod';
import { conflit, introuvable } from '../../../utils/http-error.js';
import type { Catalogue } from '../../contenu/catalogue.service.js';

/**
 * Ressources gérées dans l'admin. Chacune décrit :
 *  - `schema`   : ce que l'admin envoie (même forme que la lecture publique) ;
 *  - `ecrire`   : l'écriture dans les tables (création ou remplacement), dans une transaction ;
 *  - `supprimer`: la suppression (avec un message clair si l'élément est encore utilisé) ;
 *  - `lire`     : où retrouver l'élément dans le catalogue après écriture.
 */
export type Ressource<S extends z.ZodType = z.ZodType> = {
  nom: string;
  schema: S;
  lire: (c: Catalogue) => { id: string }[];
  ecrire: (client: pg.PoolClient, id: string, data: z.infer<S>, creation: boolean) => Promise<void>;
  supprimer: (client: pg.PoolClient, id: string) => Promise<void>;
};

export const identifiant = (max: number) =>
  z
    .string({ error: 'L’identifiant est obligatoire.' })
    .trim()
    .min(1)
    .max(max, { error: `L’identifiant fait ${max} caractères au maximum.` })
    .regex(/^[a-z0-9][a-z0-9-]*$/, {
      error: 'Identifiant : minuscules, chiffres et tirets uniquement.',
    });
export const requis = (champ: string, max = 500) =>
  z
    .string({ error: `${champ} : champ obligatoire.` })
    .trim()
    .min(1, { error: `${champ} : champ obligatoire.` })
    .max(max, { error: `${champ} : texte trop long.` });
export const optionnel = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
export const liste = z.array(z.string().trim().min(1).max(2000)).max(100).default([]);
export const niveau = z.enum(['faible', 'moyen', 'fort'], {
  error: 'Niveau attendu : faible, moyen ou fort.',
});
export const regions = z.object({ tn: niveau, eu: niveau, na: niveau, gcc: niveau });
export const rang = z
  .number()
  .int()
  .min(1)
  .max(500)
  .nullish()
  .transform((v) => v ?? null);

/** Exécute une suppression ; « encore utilisé ailleurs » (clé étrangère) devient un 409 explicite. */
export async function supprimerLigne(
  client: pg.PoolClient,
  sql: string,
  id: string,
  nom: string,
  siLie: string,
) {
  try {
    const { rowCount } = await client.query(sql, [id]);
    if (!rowCount) throw introuvable(`${nom} introuvable.`);
  } catch (error) {
    if ((error as { code?: string }).code === '23503') throw conflit(siLie);
    throw error;
  }
}

/** Vérifie qu'une mise à jour a bien trouvé sa ligne. */
export function verifier(r: pg.QueryResult, nom: string) {
  if (!r.rowCount) throw introuvable(`${nom} introuvable.`);
}
