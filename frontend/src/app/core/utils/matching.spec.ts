import combinaisonsJson from '../../../../../data/v4/combinaisons.json';
import domainesJson from '../../../../../data/v4/domaines.json';
import { Combinaison, Domaine } from '../models/models';
import {
  amplifier,
  classerDomaines,
  compat,
  facteurAmplification,
  orienter,
  SEUIL_PRUDENCE,
} from './matching';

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

  it('matériel + code, ambition robots → combinaison em-iot (avec l’amplification)', () =>
    expect(resultat([4.5, 3, 3.5, 5, 4, 3.5, 3, 3], [2, 1, 1, 1, 2, 1, 3, 5, 1, 1, 2])).toBe(
      'em-iot',
    ));

  it('profil équipe / créatif → gl + Management', () =>
    expect(resultat([1, 2, 5, 4, 2, 5, 3, 2])).toBe('gl-mi'));

  it('maths + images → combinaison ia-sm', () =>
    expect(resultat([1.5, 5, 3, 2.5, 4.5, 4.5, 3.5, 4.5])).toBe('ia-sm'));

  it('maths + images, réponses plus prudentes → ia (avec l’amplification)', () =>
    expect(resultat([3, 5, 3, 2.5, 5, 4, 3.5, 5])).toBe('ia'));

  it('profil IA prudent → ia (grâce à l’amplification)', () =>
    expect(resultat([2, 4.2, 3, 2.4, 4.2, 3.6, 3, 4.2])).toBe('ia'));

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

describe('réponses prudentes : amplification', () => {
  it('ne change rien pour des réponses franches', () => {
    const notes = [1, 5, 3, 2, 5, 4, 3, 5];
    expect(facteurAmplification(notes)).toBe(1);
    expect(amplifier(notes)).toEqual(notes);
  });

  it('accentue des réponses prudentes (k plafonné à 2,5)', () => {
    // Profil IA prudent de ATLAS.md : accentué, mais sous le seuil du message.
    const k = facteurAmplification([2, 4.2, 3, 2.4, 4.2, 3.6, 3, 4.2]);
    expect(k).toBeGreaterThan(1);
    expect(k).toBeLessThan(SEUIL_PRUDENCE);
    // Réponses toutes proches de « Moyennement » : message affiché.
    expect(facteurAmplification([2.5, 3.6, 3, 2.7, 3.6, 3.3, 3, 3.6])).toBeGreaterThan(
      SEUIL_PRUDENCE,
    );
    expect(k).toBeLessThanOrEqual(2.5);
    expect(facteurAmplification([3, 3.1, 3, 3, 3, 3, 3, 3])).toBe(2.5);
  });

  it('k = 1 pour des notes toutes égales (pas de division par zéro)', () =>
    expect(facteurAmplification([3, 3, 3, 3])).toBe(1));
});
