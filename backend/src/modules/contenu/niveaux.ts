/** Niveaux (jamais de chiffre affiché) et leur agrégation, comme dans la vue SQL v_niveau_domaine. */
export type Niveau = 'faible' | 'moyen' | 'fort';
export const NIVEAUX: Niveau[] = ['faible', 'moyen', 'fort'];
export const REGIONS = ['tn', 'eu', 'na', 'gcc'] as const;
export type RegionId = (typeof REGIONS)[number];
export type DemandeRegions = Record<RegionId, Niveau>;
export type Demande = { '2030': DemandeRegions; actuelle: DemandeRegions };
export type NiveauxMetier = {
  exposition: Niveau;
  risque: Niveau;
  avenir: Niveau;
  /** Ouverture aux débutants : facilité à décrocher le métier en sortie d'école. */
  debutants: Niveau;
  demande: Demande;
};

const rang = (n: Niveau) => NIVEAUX.indexOf(n) + 1;
/** Niveau le plus proche d'une moyenne de rangs (x,5 arrondi vers le haut), comme niveau_de() en SQL. */
const niveauDe = (moyenne: number): Niveau =>
  NIVEAUX[Math.max(1, Math.min(3, Math.floor(moyenne + 0.5))) - 1]!;

/** Niveaux d'un ensemble de métiers (domaine, sous-domaine, combinaison). */
export function agreger(niveaux: NiveauxMetier[]) {
  const moyenne = (f: (n: NiveauxMetier) => Niveau) =>
    niveauDe(niveaux.reduce((s, n) => s + rang(f(n)), 0) / Math.max(niveaux.length, 1));
  const repartition = (f: (n: NiveauxMetier) => Niveau) =>
    Object.fromEntries(NIVEAUX.map((x) => [x, niveaux.filter((n) => f(n) === x).length])) as Record<
      Niveau,
      number
    >;
  const demande = (h: '2030' | 'actuelle') =>
    Object.fromEntries(REGIONS.map((r) => [r, moyenne((n) => n.demande[h][r])])) as DemandeRegions;
  return {
    nbMetiers: niveaux.length,
    exposition: moyenne((n) => n.exposition),
    expositionRepartition: repartition((n) => n.exposition),
    risque: moyenne((n) => n.risque),
    risqueRepartition: repartition((n) => n.risque),
    avenir: moyenne((n) => n.avenir),
    avenirRepartition: repartition((n) => n.avenir),
    debutants: moyenne((n) => n.debutants),
    debutantsRepartition: repartition((n) => n.debutants),
    demande: { '2030': demande('2030'), actuelle: demande('actuelle') },
  };
}
