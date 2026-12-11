import { CENTRE, ROSACE, corde, lignes, ordonner, positionCercle } from './geometrie';

describe('Géométrie de la rosace', () => {
  it('domaines à égale distance du centre, le premier en haut', () => {
    const points = Array.from({ length: 11 }, (_, i) => positionCercle(i, 11));
    expect(points[0]).toEqual({ x: CENTRE.x, y: CENTRE.y - ROSACE.rayon });
    for (const p of points) {
      expect(Math.hypot(p.x - CENTRE.x, p.y - CENTRE.y)).toBeCloseTo(ROSACE.rayon, 0);
    }
    const ecart = (i: number) =>
      Math.hypot(points[i]!.x - points[(i + 1) % 11]!.x, points[i]!.y - points[(i + 1) % 11]!.y);
    expect(ecart(0)).toBeCloseTo(ecart(5), 0);
  });

  it('corde courbe tirée vers le centre, jamais une droite', () => {
    const a = positionCercle(0, 11);
    const b = positionCercle(4, 11);
    const { d, ctrl } = corde(a, b);
    expect(d).toContain('Q');
    const milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    expect(Math.hypot(ctrl.x - CENTRE.x, ctrl.y - CENTRE.y)).toBeLessThan(
      Math.hypot(milieu.x - CENTRE.x, milieu.y - CENTRE.y),
    );
  });

  it('ordre du cercle, puis les domaines inconnus', () => {
    expect(ordonner(['zz', 'cy', 'ia'], ['ia', 'cl', 'cy'])).toEqual(['ia', 'cy', 'zz']);
  });

  it('noms longs sur deux lignes', () => {
    expect(lignes('IoT & Robotique')).toEqual(['IoT &', 'Robotique']);
    expect(lignes('Cyber')).toEqual(['Cyber']);
  });
});
