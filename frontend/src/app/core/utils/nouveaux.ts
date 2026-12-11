/**
 * Métiers ajoutés avec les données v4.1 (publiées le 5 décembre 2026) :
 * repère « nouveau » dans l'explorateur pendant un mois.
 */
export const METIERS_NOUVEAUX: ReadonlySet<string> = new Set([
  'ia-analytics',
  'cy-ia',
  'rt-6g',
  'rt-prive',
  'rt-ntn',
  'rt-dcn',
  'em-riscv',
  'sm-multimodal',
]);
/** Fin de la période « nouveau » (exclue). */
export const NOUVEAUX_JUSQU_AU = new Date('2027-01-05T00:00:00');

export function estNouveau(id: string, maintenant: Date = new Date()): boolean {
  return maintenant < NOUVEAUX_JUSQU_AU && METIERS_NOUVEAUX.has(id);
}
