/**
 * Géométrie de la Carte des domaines (présentation seulement, pas du contenu) :
 * placement proposé dans carte_positions.json (domaines qui se combinent rapprochés,
 * Management au centre, le moins de croisements possible).
 */
export const VUE = { largeur: 800, hauteur: 640 };
export const BLOC = { largeur: 150, hauteur: 56 };

export const POSITIONS: Record<string, { x: number; y: number }> = {
  rf: { x: 90, y: 90 },
  sm: { x: 250, y: 90 },
  gl: { x: 400, y: 90 },
  cl: { x: 710, y: 90 },
  rt: { x: 90, y: 320 },
  cy: { x: 250, y: 320 },
  mi: { x: 400, y: 320 },
  ia: { x: 550, y: 320 },
  em: { x: 90, y: 550 },
  iot: { x: 550, y: 550 },
  mq: { x: 710, y: 550 },
};

export type Point = { x: number; y: number };

/** Position d'un domaine ; un domaine ajouté par l'admin est placé sur la ligne du bas. */
export function position(id: string, rang: number): Point {
  return POSITIONS[id] ?? { x: 90 + ((rang * 160) % 640), y: 610 };
}

/** Point où la demi-droite partant du centre `c` vers `vers` sort du bloc. */
export function bord(c: Point, vers: Point, marge = 4): Point {
  const dx = vers.x - c.x;
  const dy = vers.y - c.y;
  const hw = BLOC.largeur / 2 + marge;
  const hh = BLOC.hauteur / 2 + marge;
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: c.x + dx * t, y: c.y + dy * t };
}

/** Le segment [a, b] traverse-t-il le bloc centré en `c` ? */
export function traverse(a: Point, b: Point, c: Point): boolean {
  for (let t = 0.05; t < 0.95; t += 0.01) {
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (Math.abs(x - c.x) < BLOC.largeur / 2 + 6 && Math.abs(y - c.y) < BLOC.hauteur / 2 + 6) {
      return true;
    }
  }
  return false;
}

/**
 * Chemin SVG entre deux blocs : droit, ou courbé pour contourner les blocs qu'il traverserait.
 * Renvoie aussi le milieu (pour placer l'étiquette éventuelle).
 */
export function chemin(a: Point, b: Point, obstacles: Point[]): { d: string; milieu: Point } {
  const genants = obstacles.filter((o) => traverse(a, b, o));
  if (!genants.length) {
    const p1 = bord(a, b);
    const p2 = bord(b, a);
    return {
      d: `M${r(p1.x)},${r(p1.y)} L${r(p2.x)},${r(p2.y)}`,
      milieu: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }
  // Point de contrôle décalé perpendiculairement, du côté opposé aux blocs gênants.
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const longueur = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let nx = -(b.y - a.y) / longueur;
  let ny = (b.x - a.x) / longueur;
  const o = genants[0];
  if ((o.x - mx) * nx + (o.y - my) * ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const decalage = 120;
  const ctrl = { x: mx + nx * decalage, y: my + ny * decalage };
  const p1 = bord(a, ctrl);
  const p2 = bord(b, ctrl);
  return {
    d: `M${r(p1.x)},${r(p1.y)} Q${r(ctrl.x)},${r(ctrl.y)} ${r(p2.x)},${r(p2.y)}`,
    milieu: { x: (p1.x + 2 * ctrl.x + p2.x) / 4, y: (p1.y + 2 * ctrl.y + p2.y) / 4 },
  };
}

const r = (n: number) => Math.round(n * 10) / 10;
