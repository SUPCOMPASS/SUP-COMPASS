import combinaisonsJson from '../../../../../data/v4/combinaisons.json';
import domainesJson from '../../../../../data/v4/domaines.json';
import { Combinaison, Domaine } from '../models/models';
import { classerDomaines, compat, orienter } from './matching';

// Données de référence (data/v4) : les tests portent sur les vrais profils des 11 domaines.
const domaines = domainesJson as unknown as Domaine[];
const combinaisons = combinaisonsJson as unknown as Combinaison[];

/** Identifiant du résultat (domaine ou combinaison), ou « uniforme ». */
function resultat(notes: number[], ambitions: number[] | null = null): string {
  const o = orienter(notes, classerDomaines(notes, domaines, ambitions), combinaisons);
  return o.type === 'uniforme' ? 'uniforme' : o.id;
}

describe('compat', () => {
  it('vaut 100 pour un profil de même forme, quel que soit son niveau', () => {
    expect(compat([1, 2, 3], [3, 4, 5])).toBe(100);
  });

  it('diminue avec l’écart de forme', () => {
    expect(compat([5, 0], [0, 5])).toBe(0);
    expect(compat([5, 0], [5, 1])).toBeCloseTo(90);
  });
});

describe('Atlas v4 : cas de ATLAS.md §4', () => {
  // Ordre des critères : materiel, maths, equipe, concret, code, creativite, rigueur, recherche.
  // Ordre des ambitions : ia, cy, cl, gl, rt, rf, em, iot, sm, mq, mi.
  it('profil IA pur → ia', () => expect(resultat([1, 5, 3, 2, 5, 4, 3, 5])).toBe('ia'));

  it('même profil, ambition IA → ia', () =>
    expect(resultat([1, 5, 3, 2, 5, 4, 3, 5], [5, 1, 1, 1, 0, 0, 1, 1, 1, 2, 1])).toBe('ia'));

  it('électronicien → em', () => expect(resultat([5, 3, 3, 5, 4, 3, 4, 2])).toBe('em'));

  it('matériel + code, ambition robots → iot', () =>
    expect(resultat([4.5, 3, 3.5, 5, 4, 3.5, 3, 3], [2, 1, 1, 1, 2, 1, 3, 5, 1, 1, 2])).toBe(
      'iot',
    ));

  it('profil équipe / créatif → gl + Management', () =>
    expect(resultat([1, 2, 5, 4, 2, 5, 3, 2])).toBe('gl-mi'));

  it('maths + images → combinaison ia-sm', () =>
    expect(resultat([3, 5, 3, 2.5, 5, 4, 3.5, 5])).toBe('ia-sm'));

  it('données + sécurité → combinaison ia-cy', () =>
    expect(resultat([1.5, 4, 3, 2.5, 5, 3.5, 4, 4], [4, 5, 2, 2, 1, 1, 1, 1, 1, 3, 1])).toBe(
      'ia-cy',
    ));

  it('profil plat → réponses trop uniformes', () =>
    expect(resultat([3, 3, 3, 3, 3, 3, 3, 3])).toBe('uniforme'));

  it('ignorer les ambitions les retire du calcul (elles ne valent pas 0)', () => {
    const notes = [1, 5, 3, 2, 5, 4, 3, 5];
    const sans = classerDomaines(notes, domaines, null);
    const zeros = classerDomaines(notes, domaines, Array<number>(11).fill(0));
    expect(sans[0].score).toBeCloseTo(100);
    expect(zeros[0].score).not.toBeCloseTo(sans[0].score);
  });

  it('Management n’est jamais proposé seul', () => {
    // Profil identique à celui de Management : le résultat reste un domaine technique + Management.
    const mi = domaines.find((d) => d.id === 'mi')!;
    const o = orienter(mi.profil, classerDomaines(mi.profil, domaines), combinaisons);
    expect(o.type).toBe('management');
  });
});
