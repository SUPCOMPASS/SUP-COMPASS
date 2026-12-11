import metiersJson from '../../../../../../../data/v4/metiers.json';
import { Metier } from '../../../../core/models/models';
import { RANG_NIVEAU } from '../../../../core/utils/niveaux';
import { estNouveau } from '../../../../core/utils/nouveaux';
import { estSourceDesNiveaux, trierMetiers } from './metiers';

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

  it('débutants : les métiers les plus ouverts d’abord', () => {
    const tri = trierMetiers(metiers, 'debutants').map((m) => RANG_NIVEAU[m.niveaux.debutants]);
    expect(tri).toEqual([...tri].sort((a, b) => b - a));
  });

  it('garde tous les métiers', () => {
    expect(trierMetiers(metiers, 'nom').length).toBe(metiers.length);
  });
});

describe('repère « nouveau » et sources des niveaux', () => {
  it('les 8 nouveaux métiers pendant un mois après la publication', () => {
    const decembre = new Date('2026-12-10T12:00:00');
    expect(metiers.filter((m) => estNouveau(m.id, decembre)).length).toBe(8);
    expect(estNouveau('rt-6g', new Date('2027-01-04T23:00:00'))).toBe(true);
    expect(estNouveau('rt-6g', new Date('2027-01-05T00:00:00'))).toBe(false);
    expect(estNouveau('ia-data-scientist', decembre)).toBe(false);
  });

  it('sources du marché et de l’IA, pas les documents de l’école', () => {
    expect(estSourceDesNiveaux('S46')).toBe(true);
    expect(estSourceDesNiveaux('S20')).toBe(true);
    expect(estSourceDesNiveaux('S1')).toBe(false);
    expect(estSourceDesNiveaux('S34')).toBe(false);
  });
});
