import { Combinaison, Domaine } from '../models/models';

/**
 * Calcul du résultat de l'Atlas et du quiz (règles du §3 de ATLAS.md, dans le projet de données supcompass-v4) : chaque domaine reçoit un score
 * de compatibilité avec les notes de l'étudiant, puis on propose un domaine, une combinaison de deux
 * domaines ou un domaine « + Management ». Les profils sont centrés sur leur moyenne : on compare
 * ce qui ressort des réponses, pas leur niveau général.
 */

/** Notes de 0 à 5 ; 3 est la note neutre (« Moyennement »). */
export const MAX_NOTE = 5;
export const NOTE_NEUTRE = 3;
/** Écart maximal (en points) pour proposer une combinaison ou « + Management » (atlas_seuil_combinaison). */
export const SEUIL_COMBINAISON = 4;
/** Poids des ambitions dans le score d'un domaine (atlas_poids_ambitions). */
export const POIDS_AMBITIONS = 0.5;
/** Management : passerelle, jamais proposé seul. */
export const ID_MANAGEMENT = 'mi';

/** Valeurs diminuées de leur moyenne : on compare la forme d'un profil, pas son niveau. */
export function centrer(valeurs: readonly number[]): number[] {
  const moyenne = valeurs.reduce((a, b) => a + b, 0) / Math.max(valeurs.length, 1);
  return valeurs.map((v) => v - moyenne);
}

/** Réponses prudentes : écart moyen aux moyennes visé, facteur maximal, seuil du message (ATLAS.md §3.4). */
export const ECART_VISE = 0.98;
export const AMPLIFICATION_MAX = 2.5;
export const SEUIL_PRUDENCE = 1.5;

/**
 * Facteur d'amplification des réponses : k = min(2,5 ; max(1 ; 0,98 / moyenne(|cᵢ|))),
 * cᵢ = note − moyenne. Vaut 1 pour des réponses franches ou toutes égales.
 */
export function facteurAmplification(valeurs: readonly number[]): number {
  const c = centrer(valeurs);
  const ecart = c.reduce((s, x) => s + Math.abs(x), 0) / Math.max(c.length, 1);
  if (ecart === 0) return 1;
  return Math.min(AMPLIFICATION_MAX, Math.max(1, ECART_VISE / ecart));
}

/**
 * Réponses amplifiées : moyenne + k × (note − moyenne). Comme compat() compare des valeurs
 * centrées, cela revient à c' = k × c ; les réponses franches (k = 1) ne changent pas.
 */
export function amplifier(valeurs: readonly number[]): number[] {
  const k = facteurAmplification(valeurs);
  if (k === 1) return [...valeurs];
  const moyenne = valeurs.reduce((a, b) => a + b, 0) / valeurs.length;
  return valeurs.map((v) => moyenne + k * (v - moyenne));
}

/** Compatibilité (0 à 100) entre les notes de l'étudiant et le profil d'un domaine. */
export function compat(notes: readonly number[], profil: readonly number[]): number {
  if (!notes.length) return 0;
  const v = centrer(notes);
  const p = centrer(notes.map((_, i) => profil[i] ?? 0));
  const ecart = v.reduce((somme, x, i) => somme + Math.abs(x - (p[i] ?? 0)), 0);
  return 100 * (1 - ecart / (MAX_NOTE * notes.length));
}

/** Score exact (tri) et score arrondi (affichage dans l'Atlas seulement). */
export type DomaineScore = { domaine: Domaine; score: number; match: number };

/**
 * Score de chaque domaine : compat(compétences) si les ambitions sont ignorées (null),
 * sinon 0,5 × compat(compétences) + 0,5 × compat(ambitions). Ignorer ≠ mettre à 0.
 * Les réponses prudentes sont d'abord amplifiées (compétences et ambitions, séparément).
 * Trié du plus proche au plus lointain (Management compris).
 */
export function classerDomaines(
  notes: readonly number[],
  domaines: readonly Domaine[],
  ambitions: readonly number[] | null = null,
  poidsAmbitions = POIDS_AMBITIONS,
): DomaineScore[] {
  const n = amplifier(notes);
  const a = ambitions ? amplifier(ambitions) : null;
  return domaines
    .map((domaine) => {
      const comp = compat(n, domaine.profil);
      const score = a
        ? (1 - poidsAmbitions) * comp + poidsAmbitions * compat(a, domaine.profilAmbitions ?? [])
        : comp;
      return { domaine, score, match: Math.round(score) };
    })
    .sort((a, b) => b.score - a.score);
}

/** Toutes les notes de compétences égales : aucun résultat ne peut être proposé. */
export function profilUniforme(notes: readonly number[]): boolean {
  return notes.length > 0 && notes.every((n) => n === notes[0]);
}

/** Résultat de l'Atlas : un domaine, une combinaison, un domaine « + Management », ou rien. */
export type Orientation =
  | { type: 'domaine'; id: string; domaine: Domaine }
  | { type: 'combinaison'; id: string; combinaison: Combinaison }
  | { type: 'management'; id: string; domaine: Domaine; combinaison: Combinaison | null }
  | { type: 'uniforme' };

/** Combinaison qui relie exactement les deux domaines. */
export function trouverCombinaison(
  combinaisons: readonly Combinaison[],
  a: string,
  b: string,
): Combinaison | null {
  return combinaisons.find((c) => c.domaines.includes(a) && c.domaines.includes(b)) ?? null;
}

/**
 * Règles de résultat (ATLAS.md §3), sur les domaines techniques :
 * 1. score(Management) ≥ score(1er) − seuil → « 1er + Management » ;
 * 2. sinon, 1er et 2e à « seuil » points ou moins et paire existante → la combinaison ;
 * 3. sinon → le 1er domaine seul.
 */
export function orienter(
  notes: readonly number[],
  classement: readonly DomaineScore[],
  combinaisons: readonly Combinaison[],
  seuil = SEUIL_COMBINAISON,
): Orientation {
  if (profilUniforme(notes)) return { type: 'uniforme' };
  const techniques = classement.filter((d) => d.domaine.type !== 'passerelle');
  const management = classement.find((d) => d.domaine.id === ID_MANAGEMENT);
  const [premier, second] = techniques;
  if (!premier) return { type: 'uniforme' };

  if (management && management.score >= premier.score - seuil) {
    const combinaison = trouverCombinaison(combinaisons, premier.domaine.id, ID_MANAGEMENT);
    return {
      type: 'management',
      id: combinaison?.id ?? premier.domaine.id,
      domaine: premier.domaine,
      combinaison,
    };
  }
  if (second && premier.score - second.score <= seuil) {
    const combinaison = trouverCombinaison(combinaisons, premier.domaine.id, second.domaine.id);
    if (combinaison) return { type: 'combinaison', id: combinaison.id, combinaison };
  }
  return { type: 'domaine', id: premier.domaine.id, domaine: premier.domaine };
}

/** Nom affiché d'une orientation. */
export function nomOrientation(o: Orientation): string {
  switch (o.type) {
    case 'domaine':
      return o.domaine.nom;
    case 'combinaison':
      return o.combinaison.nom;
    case 'management':
      return o.combinaison?.nom ?? `${o.domaine.nom} + Management`;
    default:
      return '';
  }
}

/** Lien vers la fiche (1 clic depuis le résultat). */
export function lienOrientation(o: Orientation): string {
  switch (o.type) {
    case 'domaine':
      return `/domaines/domaine/${o.domaine.id}`;
    case 'combinaison':
      return `/domaines/combo/${o.combinaison.id}`;
    case 'management':
      return o.combinaison
        ? `/domaines/combo/${o.combinaison.id}`
        : `/domaines/domaine/${o.domaine.id}`;
    default:
      return '/quiz';
  }
}
