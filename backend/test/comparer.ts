/** Compare deux valeurs JSON ; renvoie la liste des chemins qui diffèrent (tableaux de chaînes comparés sans ordre). */
export function differences(a: unknown, b: unknown, chemin = '', sortie: string[] = []): string[] {
  if (sortie.length > 30) return sortie;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.every((x) => typeof x !== 'object') && b.every((x) => typeof x !== 'object')) {
      const sa = JSON.stringify([...a].sort()),
        sb = JSON.stringify([...b].sort());
      if (sa !== sb)
        sortie.push(
          `${chemin} : ${JSON.stringify(a).slice(0, 120)} ≠ ${JSON.stringify(b).slice(0, 120)}`,
        );
      return sortie;
    }
    if (a.length !== b.length) sortie.push(`${chemin} : longueur ${a.length} ≠ ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++)
      differences(a[i], b[i], `${chemin}[${i}]`, sortie);
    return sortie;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const cles = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of cles)
      differences(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k],
        `${chemin}.${k}`,
        sortie,
      );
    return sortie;
  }
  if (a !== b && !(a == null && b == null))
    sortie.push(`${chemin} : ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  return sortie;
}
