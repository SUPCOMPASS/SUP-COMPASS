import metiersJson from '../../../../../../../data/v4/metiers.json';
import { Metier } from '../../../../core/models/models';
import { RANG_NIVEAU } from '../../../../core/utils/niveaux';
import { trierMetiers } from './metiers';

const metiers = metiersJson as unknown as Metier[];

describe('trierMetiers', () => {
  it('risque : les métiers au risque IA le plus faible d’abord', () => {
    const tri = trierMetiers(metiers, 'risque').map((m) => RANG_NIVEAU[m.niveaux.risque]);
    expect(tri).toEqual([...tri].sort((a, b) => a - b));
  });

  it('demande en Tunisie : la plus forte d’abord', () => {
    const tri = trierMetiers(metiers, 'tn').map((m) => RANG_NIVEAU[m.niveaux.demande.actuelle.tn]);
    expect(tri).toEqual([...tri].sort((a, b) => b - a));
  });

  it('garde tous les métiers', () => {
    expect(trierMetiers(metiers, 'nom').length).toBe(metiers.length);
  });
});
