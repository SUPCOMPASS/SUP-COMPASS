/**
 * Modèles de données de SUP'COMPASS v4 (mêmes formes que data/v4/*.json, servis par l'API).
 * Alias `type` pour rester compatibles avec le CRUD admin générique.
 */
export type CritereType = 'interet' | 'disposition';
export type Role = 'student' | 'admin';

// ---------- Niveaux (jamais de chiffre affiché) ----------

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

// ---------- Atlas des compétences ----------

/** Critère de l'atlas (un curseur + un axe du radar). */
export type Critere = { id: string; label: string; type: CritereType; ordre: number };

export type AffirmationQuiz = { id: string; critere: string; texte: string; ordre: number };
export type ChoixEchelle = { valeur: number; label: string };
/** Ambition (thème de passion) notée de 0 à 5 dans le quiz, étape facultative. */
export type Ambition = { id: string; domaineId: string; label: string; court: string };
export type QuizAtlas = {
  id: string;
  titre: string;
  echelle: ChoixEchelle[];
  methode: string;
  affirmations: AffirmationQuiz[];
  ambitions: { titre: string; consigne: string; items: Ambition[] };
  /** Poids des ambitions dans le score d'un domaine (0,5 par défaut). */
  poidsAmbitions: number;
};

// ---------- Domaines, sous-domaines, combinaisons, métiers ----------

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

// ---------- Plan d'études ----------

export type Evaluation = { tp: number; at: number; pr: number; ds: number; ex: number };

/** Unité d'enseignement. Identifiée par son code ; afficher toujours son intitulé, jamais le code seul. */
export type Ue = {
  code: string;
  intitule: string;
  semestre: string;
  annee: string;
  parcours: string;
  parent: string | null;
  type: string;
  heures: number;
  ects: number;
  /** null quand la répartition n'est pas connue. */
  evaluation: Evaluation | null;
  /** Origine de la ligne dans le plan d'études. */
  source: string;
  /** Sert au calcul, ne pas afficher en chiffres. */
  correlation: Record<string, number>;
};

export type Ee = {
  id: string;
  ueCode: string;
  intitule: string;
  heuresTotal: number;
  periode: string;
  coef: number;
  /** Sert au calcul, ne pas afficher en chiffres. */
  domaines: Record<string, number>;
};

export type Option = {
  id: string;
  sigle: string;
  nom: string;
  ues: string[];
  /** Sert au calcul, ne pas afficher en chiffres. */
  adequation: Record<string, number>;
  domainesPrincipaux: string[];
};

// ---------- Écoles et programmes ----------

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
  admissions: Record<string, unknown>[];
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

// ---------- Référentiels ----------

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
export type Parametre = { cle: string; valeur: unknown; description: string };

// ---------- Données personnelles ----------

export type Utilisateur = { id: string; prenom: string; nom: string; email: string; role: Role };

/** Résultat de l'Atlas à enregistrer (POST /moi/resultats). */
export type NouveauResultat = {
  /** 8 notes de compétences (0 à 5). */
  notes: number[];
  /** 11 notes d'ambitions, ou null si l'étape a été passée. */
  ambitions: number[] | null;
  /** Identifiant du domaine arrivé en tête. */
  resultat: string | null;
  classement: { domaineId: string; match: number }[];
};

/** Résultat enregistré (date de l'API). */
export type ResultatAtlas = NouveauResultat & { id: string; date: string };

/** Domaine mis en favori par l'utilisateur connecté (ressource /moi/favoris de l'API). */
export type Favori = { id: string; domaineId: string; creeLe?: string };

/** Message envoyé depuis la page Contact (POST /messages). */
export type MessageContact = { nom: string; email: string; message: string };

/** Message reçu, vu par l'admin (GET /admin/messages). */
export type MessageRecu = MessageContact & { id: string; envoyeLe: string; lu: boolean };
