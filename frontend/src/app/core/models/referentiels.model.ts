/** Référentiels : glossaire, régions, sources, secteurs. */
import type { Niveau, RegionId } from './niveaux.model';

export type TermeGlossaire = {
  id: string;
  terme: string;
  categorie: string;
  court: string;
  detail: string;
  /** Sens de chaque niveau (pour les badges). */
  niveaux?: Partial<Record<Niveau, string>>;
};

export type Region = { id: RegionId; nom: string };
/** Source citée (GET /sources). */
export type Source = { id: string; titre: string; url: string | null; fiabilite: string };
export type Secteur = { id: string; nom: string };
