import { POSITIONS, bord, chemin, traverse } from './carte';

describe('Géométrie de la carte des domaines', () => {
  it('le lien part du bord du bloc, pas du centre', () => {
    expect(bord({ x: 0, y: 0 }, { x: 500, y: 0 }, 0)).toEqual({ x: 75, y: 0 });
  });

  it('contourne un bloc placé sur la ligne droite (IA ↔ Cyber passe par Management)', () => {
    expect(traverse(POSITIONS['ia'], POSITIONS['cy'], POSITIONS['mi'])).toBe(true);
    expect(chemin(POSITIONS['ia'], POSITIONS['cy'], [POSITIONS['mi']]).d).toContain('Q');
  });

  it('trace droit quand rien ne gêne', () => {
    expect(chemin(POSITIONS['rf'], POSITIONS['sm'], [POSITIONS['gl']]).d).toContain('L');
  });
});
