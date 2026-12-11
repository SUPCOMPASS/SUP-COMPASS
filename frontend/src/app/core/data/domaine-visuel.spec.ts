import domaines from '../../../../../data/v4/domaines.json';
import { DOMAINE_VISUEL, ORDRE_CERCLE, visuelDomaine } from './domaine-visuel';

/** Contraste WCAG entre deux couleurs #rrggbb. */
function contraste(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe('identité visuelle des domaines', () => {
  it('chaque domaine a une icône, une couleur et un nom court', () => {
    for (const d of domaines as { id: string }[]) {
      const v = DOMAINE_VISUEL[d.id];
      expect(v, d.id).toBeDefined();
      expect(v!.icone).toBeTruthy();
      expect(v!.nomCourt.length).toBeGreaterThan(0);
    }
  });

  it('11 couleurs différentes, icône blanche lisible (contraste ≥ 4,5:1)', () => {
    const couleurs = Object.values(DOMAINE_VISUEL).map((v) => v.couleur);
    expect(new Set(couleurs).size).toBe(11);
    for (const c of couleurs) expect(contraste(c, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('le cercle contient les 11 domaines une fois chacun', () => {
    expect([...ORDRE_CERCLE].sort()).toEqual(Object.keys(DOMAINE_VISUEL).sort());
  });

  it('un domaine inconnu reçoit un visuel neutre avec son nom', () => {
    expect(visuelDomaine('zz', 'Nouveau domaine').nomCourt).toBe('Nouveau domaine');
  });
});
