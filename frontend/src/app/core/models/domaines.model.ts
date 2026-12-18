/** Domaines, sous-domaines, combinaisons, métiers et parcours conseillés. */
import type { Niveaux, NiveauxAgreges } from './niveaux.model';

export type DomaineType = 'technique' | 'passerelle';

export type UeCritique = {
  code: string;
  intitule: string;
  semestre: string;
  score: number;
  priorite: number;
};
export type EeCle = { id: string; intitule: string; ueCode: string };
export type OptionAdequation = { sigle: string; adequation: number };
export type LienDoubleDiplome = { programmeId: string; ecoleId: string; filieres: string[] };

export type Domaine = {
  id: string;
  nom: string;
  icone: string;
  couleur: string;
  statut: string;
  type: DomaineType;
  ordre: number;
  resume: string;
  enBref: string[];
  tuVasAimerSi: string[];
  prerequis: string[];
  competences: string[];
  outils: string[];
  certifications: string[];
  clubs: string[];
  /** Profil du domaine sur les critères de l'atlas (0 à 5, ordre de criteres.json). */
  profil: number[];
  /** Profil du domaine sur les 11 ambitions (0 à 5, ordre de ambitions.json). */
  profilAmbitions: number[];
  sousDomaines: string[];
  metiers: string[];
  metiersLies: string[];
  niveaux: NiveauxAgreges;
  ueCritiques: UeCritique[];
  eeCles: EeCle[];
  optionsSupcom: OptionAdequation[];
  doublesDiplomes: LienDoubleDiplome[];
  /** Identifiants de programmes de mobilité (MND). */
  mobilites: string[];
};

export type SousDomaine = {
  id: string;
  domaineId: string;
  nom: string;
  ordre: number;
  metiers: string[];
  niveaux: NiveauxAgreges;
};

/** Combinaison de deux domaines (ex. IA + Cyber). */
export type Combinaison = {
  id: string;
  nom: string;
  resume: string;
  domaines: string[];
  metiers: string[];
  nommee: boolean;
  niveaux: NiveauxAgreges;
  /** Codes d'UE. */
  ueCritiques: string[];
  /** Sigles d'options. */
  optionsSupcom: string[];
  /** Identifiants de programmes. */
  doublesDiplomes: string[];
  /** Filières de double diplôme, au format « programmeId:CODE » (voir lireFiliere). */
  filieres: string[];
  prerequis: string[];
};

export type Acces = 'junior' | 'expérimenté' | 'doctorat';

export type Metier = {
  id: string;
  nom: string;
  resume: string;
  domainePrincipal: string;
  sousDomaine: string;
  domaines: string[];
  isco: string;
  acces: Acces;
  secteurs: string[];
  missions: string[];
  competences: string[];
  employeursTypes: string[];
  /** « À savoir » : la réalité du marché en une phrase. */
  aSavoir: string | null;
  niveaux: Niveaux;
  /** UE utiles au métier (score interne au calcul : ne pas l'afficher en chiffres). */
  uesCles: { code: string; score: number }[];
  /** Sigles des options conseillées. */
  optionsConseillees: string[];
};

/** Fiche métier complète (GET /metiers/:id) : ajoute les éléments de méthode, jamais affichés par défaut. */
export type MetierDetail = Metier & {
  entrees: Record<string, unknown>;
  justification: string;
};

/** Étape de parcours conseillée d'un domaine ou d'une combinaison. */
export type Parcours = {
  id: string;
  cibleType: 'domaine' | 'combinaison';
  cibleId: string;
  ordre: number;
  /** « 1A », « Début 2A », « 2A », « 3A », « Après ». */
  moment: string;
  titre: string;
  contenu: string[];
  ueCodes: string[];
};
