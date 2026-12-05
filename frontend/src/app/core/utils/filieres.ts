/** Filière de double diplôme référencée par une combinaison (« programmeId:CODE »). */
export type RefFiliere = { programmeId: string; code: string };

/** Lit « telecom-paris-dd:MITRO » → { programmeId: 'telecom-paris-dd', code: 'MITRO' }. */
export function lireFiliere(ref: string): RefFiliere {
  const i = ref.indexOf(':');
  return i < 0
    ? { programmeId: ref, code: '' }
    : { programmeId: ref.slice(0, i), code: ref.slice(i + 1) };
}
