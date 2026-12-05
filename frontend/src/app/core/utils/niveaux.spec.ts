import { Metier, Niveau } from '../models/models';
import { trierParAvenir } from './niveaux';

const metier = (nom: string, avenir: Niveau, risque: Niveau) =>
  ({ id: nom, nom, niveaux: { avenir, risque } }) as Metier;

describe('trierParAvenir', () => {
  it('avenir fort d’abord, puis risque faible, puis nom', () => {
    const tri = trierParAvenir([
      metier('C', 'moyen', 'faible'),
      metier('B', 'fort', 'fort'),
      metier('A', 'fort', 'faible'),
    ]);
    expect(tri.map((m) => m.nom)).toEqual(['A', 'B', 'C']);
  });
});
