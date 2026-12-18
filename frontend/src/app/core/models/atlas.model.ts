/** Atlas des compétences et quiz d'orientation. */

export type CritereType = 'interet' | 'disposition';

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
