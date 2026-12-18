import { Programme, StageIngenieur, TypeProgramme } from '../models/models';

/** Affichage d'une valeur absente : jamais masquée, toujours « — ». */
export const VIDE = '—';

/** Libellé court d'un type de programme. */
export const LIBELLE_TYPE: Record<TypeProgramme, string> = {
  DD: 'Double diplôme',
  MND: 'Mobilité',
};

/** Mois de l'année universitaire, de septembre à août (ordre de la frise « Quand candidater ? »). */
export const MOIS_UNIVERSITAIRES = [
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
] as const;

const sansAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Rang du mois de lancement de l'appel dans l'année universitaire (0 = septembre), ou -1 s'il est inconnu. */
export function rangMoisAppel(mois: string | null): number {
  if (!mois) return -1;
  const cible = sansAccents(mois);
  return MOIS_UNIVERSITAIRES.findIndex((m) => sansAccents(m) === cible);
}

export type Frise<T> = { mois: { nom: string; programmes: T[] }[]; inconnus: T[] };

/** Place chaque programme sur le mois de lancement de son appel ; les autres vont dans « date inconnue ». */
export function placerSurFrise<T extends Pick<Programme, 'moisLancementAppel'>>(
  programmes: readonly T[],
): Frise<T> {
  const mois = MOIS_UNIVERSITAIRES.map((nom) => ({ nom, programmes: [] as T[] }));
  const inconnus: T[] = [];
  for (const p of programmes) {
    const rang = rangMoisAppel(p.moisLancementAppel);
    if (rang < 0) inconnus.push(p);
    else mois[rang]!.programmes.push(p);
  }
  return { mois, inconnus };
}

/** Nombre écrit à la française (13.25 → « 13,25 »). */
export function nombreFr(n: number): string {
  return String(n).replace('.', ',');
}

/** Texte d'une valeur, « — » si elle est absente. */
export function texte(v: string | number | null | undefined): string {
  return v === null || v === undefined || v === '' ? VIDE : String(v);
}

/** Seuils de moyenne « INDP1 / S3 » (ex. « 13,5 / 13,25 ») ; « — » si aucun n'est connu. */
export function moyennesMin(p: Pick<Programme, 'moyenneIndp1Min' | 'moyenneS3Min'>): string {
  if (p.moyenneIndp1Min === null && p.moyenneS3Min === null) return VIDE;
  const v = (n: number | null) => (n === null ? VIDE : nombreFr(n));
  return `${v(p.moyenneIndp1Min)} / ${v(p.moyenneS3Min)}`;
}

/** Durée : en mois quand elle est connue, sinon le texte de durée, sinon « — ». */
export function duree(p: Pick<Programme, 'dureeMois' | 'dureeTexte'>): string {
  return p.dureeMois ? `${p.dureeMois} mois` : texte(p.dureeTexte);
}

/** Un seuil INDP1 plus haut que la moyenne saisie ; un seuil vide ne grise jamais. */
export function seuilAuDessus(
  p: Pick<Programme, 'moyenneIndp1Min'>,
  maMoyenne: number | null,
): boolean {
  return maMoyenne !== null && p.moyenneIndp1Min !== null && p.moyenneIndp1Min > maMoyenne;
}

/** Infobulle de la pastille « Stage d'été » (d'après le règlement commun des mobilités). */
export const SENS_STAGE: Record<StageIngenieur, string> = {
  obligatoire:
    'Les admis font le stage d’été de 2A : 5 semaines au moins, après les examens, au plus tard fin août.',
  facultatif: 'Pour ce programme, le stage d’été de 2A est facultatif pour les admis.',
};

/** Année du dernier appel décrit (2026 pour l'offre 2026-2027), ou null. */
export function anneeDernierAppel(p: Pick<Programme, 'anneeReference'>): number | null {
  const m = /^(\d{4})-\d{4}$/.exec(p.anneeReference ?? '');
  return m ? Number(m[1]) : null;
}

/** Règles d'exclusion du règlement commun (dossier incomplet ou hors délai, désistement). */
export function estRegleExclusion(regle: string): boolean {
  return /refus définitif|exclut définitivement/i.test(regle);
}
