/**
 * Géométrie de la rosace des domaines (présentation seulement) : domaines à égale distance
 * sur un cercle, combinaisons en cordes courbes qui passent vers le centre.
 */
export type Point = { x: number; y: number };

/** Repère du dessin (unités du viewBox). */
export const ROSACE = { taille: 600, rayon: 212, disque: 31 };
export const CENTRE: Point = { x: ROSACE.taille / 2, y: ROSACE.taille / 2 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Position du rang-ième domaine sur `n` (le premier en haut, sens des aiguilles d'une montre). */
export function positionCercle(rang: number, n: number, rayon = ROSACE.rayon): Point {
  const angle = -Math.PI / 2 + (2 * Math.PI * rang) / Math.max(n, 1);
  return { x: r1(CENTRE.x + rayon * Math.cos(angle)), y: r1(CENTRE.y + rayon * Math.sin(angle)) };
}

/**
 * Ordre d'affichage : d'abord l'ordre du cercle, puis les domaines inconnus (ajoutés dans l'admin).
 */
export function ordonner(ids: readonly string[], ordre: readonly string[]): string[] {
  const connus = ordre.filter((id) => ids.includes(id));
  return [...connus, ...ids.filter((id) => !ordre.includes(id))];
}

/** Point situé à `distance` de `de`, en direction de `vers`. */
function avancer(de: Point, vers: Point, distance: number): Point {
  const l = Math.hypot(vers.x - de.x, vers.y - de.y) || 1;
  return { x: de.x + ((vers.x - de.x) * distance) / l, y: de.y + ((vers.y - de.y) * distance) / l };
}

/**
 * Corde courbe entre deux domaines : courbe de Bézier quadratique dont le point de contrôle
 * est tiré vers le centre (plus les domaines sont proches sur le cercle, plus la courbe est
 * douce). Elle part du bord des disques.
 */
export function corde(a: Point, b: Point, marge = ROSACE.disque + 5): { d: string; ctrl: Point } {
  const milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const ctrl = {
    x: CENTRE.x + (milieu.x - CENTRE.x) * 0.18,
    y: CENTRE.y + (milieu.y - CENTRE.y) * 0.18,
  };
  const p1 = avancer(a, ctrl, marge);
  const p2 = avancer(b, ctrl, marge);
  return {
    d: `M${r1(p1.x)},${r1(p1.y)} Q${r1(ctrl.x)},${r1(ctrl.y)} ${r1(p2.x)},${r1(p2.y)}`,
    ctrl,
  };
}

/** Coupe un nom court en lignes de 10 caractères au plus (à l'espace). */
export function lignes(nom: string, max = 10): string[] {
  if (nom.length <= max) return [nom];
  const mots = nom.split(' ');
  const sortie: string[] = [];
  let ligne = '';
  for (const mot of mots) {
    if (ligne && (ligne + ' ' + mot).length > max) {
      sortie.push(ligne);
      ligne = mot;
    } else {
      ligne = (ligne + ' ' + mot).trim();
    }
  }
  if (ligne) sortie.push(ligne);
  return sortie;
}
