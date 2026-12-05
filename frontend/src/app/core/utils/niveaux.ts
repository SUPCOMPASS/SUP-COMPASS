import { Metier, Niveau } from '../models/models';

/** Rang d'un niveau pour les tris : fort > moyen > faible. */
export const RANG_NIVEAU: Record<Niveau, number> = { faible: 1, moyen: 2, fort: 3 };

/** Métiers triés par avenir (fort d'abord), puis risque IA (faible d'abord), puis nom. */
export function trierParAvenir(metiers: readonly Metier[]): Metier[] {
  return [...metiers].sort(
    (a, b) =>
      RANG_NIVEAU[b.niveaux.avenir] - RANG_NIVEAU[a.niveaux.avenir] ||
      RANG_NIVEAU[a.niveaux.risque] - RANG_NIVEAU[b.niveaux.risque] ||
      a.nom.localeCompare(b.nom, 'fr'),
  );
}
