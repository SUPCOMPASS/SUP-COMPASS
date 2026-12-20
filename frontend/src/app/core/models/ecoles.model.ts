/** Écoles partenaires, programmes de double diplôme et de mobilité. */

export type TypeProgramme = 'DD' | 'MND';

export type Ecole = {
  id: string;
  nom: string;
  pays: string;
  ville: string | null;
  siteWeb: string | null;
  miseAJour: string;
  types: TypeProgramme[];
  domaines: string[];
  /** null tant que la donnée n'est pas renseignée (affiché « — », ne filtre pas). */
  rangMin: number | null;
  rangMax: number | null;
  deadline: string | null;
  /** Image du site (assets/ecoles/…) ou URL ; null = visuel neutre aux couleurs du site. */
  photo: string | null;
  /** Auteur et licence de la photo, affichés sous l'image. */
  photoCredit: string | null;
};

export type Filiere = {
  id: number;
  code: string;
  nom: string;
  groupe?: string;
  domaines: string[];
  description?: string;
};

/** Admissions d'une année passée (nombre d'admis, bourses, note éventuelle). */
export type Admission = {
  annee: string;
  admis: number | null;
  boursesMESRS: number | null;
  boursesEtrangeres: number | null;
  typeBoursesEtrangeres: string | null;
  note: string | null;
};

export type Programme = {
  id: string;
  ecoleId: string;
  type: TypeProgramme;
  intitule: string;
  diplomeObtenu: string;
  dureeMois: number | null;
  dureeTexte: string;
  entree: string;
  langue: string;
  places: number | string | null;
  fraisScolarite: string | null;
  moisLancementAppel: string | null;
  filieres: Filiere[];
  domaines: string[];
  eligibilite: string[];
  etapes: string[];
  calendrier: { etape: string; date: string }[];
  documents: string[];
  logement: string | null;
  bourses: { type: string; detail: string }[];
  liens: { titre: string; url: string }[];
  admissions: Admission[];
  /** Champs encore à compléter (à signaler, ne rien inventer). */
  aCompleter: string[];
  sources: string[];
  notes: string[];
  /** Vrai quand l'éligibilité ou les étapes sont celles communes à tous les programmes de l'école. */
  eligibiliteCommune?: boolean;
  etapesCommunes?: boolean;
  /** Année de l'offre décrite (ex. 2026-2027). */
  anneeReference: string | null;
  /** Moment habituel de l'appel, en clair (ex. « 2e semaine de mars »). */
  periodeAppel: string | null;
  /** Seuils sur 20, session principale. */
  moyenneIndp1Min: number | null;
  moyenneS3Min: number | null;
  /** Moyenne générale des 3 semestres, (2 × INDP1 + S3) / 3 ; null si l'école ne l'utilise pas. */
  moyenneGeneraleMin: number | null;
  /** Quelles moyennes comptent pour cette école, en clair. */
  regleMoyenne: string | null;
  toeicMin: number | null;
  /** Stage d'été de 2A pour les admis. */
  stageIngenieur: StageIngenieur | null;
};

export type StageIngenieur = 'obligatoire' | 'facultatif';

/** Règlement commun des mobilités (GET /mobilite/regles). */
export type MobiliteRegles = {
  eligibilite: string[];
  regles: string[];
  etapes: string[];
  bourses: { type: string; pour: string | null; regle: string | null }[];
  flux: {
    annee: string;
    dd: number;
    mnd: number;
    total: number;
    boursesNationales: number | null;
    boursesAutres: number | null;
  }[];
};
