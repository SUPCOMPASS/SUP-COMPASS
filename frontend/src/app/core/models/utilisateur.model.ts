/** Données personnelles : compte, résultats de l'Atlas, favoris, messages. */

export type Role = 'student' | 'admin';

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
