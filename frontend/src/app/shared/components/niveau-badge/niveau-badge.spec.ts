import { couleurNiveau } from './niveau-badge';

describe('couleurNiveau', () => {
  it('avenir et demande : fort en vert, faible en gris', () => {
    expect(couleurNiveau('avenir', 'fort')).toBe('vert');
    expect(couleurNiveau('demande', 'faible')).toBe('gris');
    expect(couleurNiveau('demande2030', 'moyen')).toBe('orange');
  });

  it('risque et exposition : fort en rouge, faible en vert', () => {
    expect(couleurNiveau('risque', 'fort')).toBe('rouge');
    expect(couleurNiveau('exposition', 'faible')).toBe('vert');
    expect(couleurNiveau('exposition', 'moyen')).toBe('orange');
  });
});
