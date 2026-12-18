/** Niveaux faible / moyen / fort et demande par région (jamais de chiffre affiché). */

export type Niveau = 'faible' | 'moyen' | 'fort';
export type RegionId = 'tn' | 'eu' | 'na' | 'gcc';
export type DemandeRegions = Record<RegionId, Niveau>;
export type Demande = { actuelle: DemandeRegions; '2030': DemandeRegions };

/** Niveaux d'un métier. */
export type Niveaux = {
  exposition: Niveau;
  risque: Niveau;
  avenir: Niveau;
  /** Ouverture aux débutants : facilité à décrocher le métier en sortie d'école. */
  debutants: Niveau;
  demande: Demande;
};

export type Repartition = Record<Niveau, number>;

/** Niveaux agrégés d'un domaine, sous-domaine ou d'une combinaison. */
export type NiveauxAgreges = Niveaux & {
  nbMetiers: number;
  expositionRepartition: Repartition;
  risqueRepartition: Repartition;
  avenirRepartition: Repartition;
  debutantsRepartition: Repartition;
};
