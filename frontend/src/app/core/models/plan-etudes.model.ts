/** Plan d'études : unités et éléments d'enseignement, options. */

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
