import { Programme } from '../models/models';
import {
  anneeDernierAppel,
  duree,
  estRegleExclusion,
  moyennesMin,
  placerSurFrise,
  rangMoisAppel,
  seuilAuDessus,
  texte,
} from './programmes';

const prog = (p: Partial<Programme>) =>
  ({ moyenneIndp1Min: null, moyenneS3Min: null, ...p }) as Programme;

describe('programmes', () => {
  it('frise : septembre en premier, août en dernier, mois inconnu à part', () => {
    expect(rangMoisAppel('Septembre')).toBe(0);
    expect(rangMoisAppel('fevrier')).toBe(5);
    expect(rangMoisAppel('Août')).toBe(11);
    const f = placerSurFrise([
      prog({ id: 'a', moisLancementAppel: 'Mars' }),
      prog({ id: 'b', moisLancementAppel: null }),
      prog({ id: 'c', moisLancementAppel: 'Mars' }),
    ]);
    expect(f.mois.map((m) => m.nom)[0]).toBe('Septembre');
    expect(f.mois[6]!.programmes.map((p) => p.id)).toEqual(['a', 'c']);
    expect(f.inconnus.map((p) => p.id)).toEqual(['b']);
  });

  it('une valeur absente s’affiche « — »', () => {
    expect(texte(null)).toBe('—');
    expect(texte('')).toBe('—');
    expect(texte(4)).toBe('4');
    expect(moyennesMin(prog({}))).toBe('—');
    expect(moyennesMin(prog({ moyenneIndp1Min: 13.5, moyenneS3Min: 13.25 }))).toBe('13,5 / 13,25');
    expect(moyennesMin(prog({ moyenneIndp1Min: 15.5 }))).toBe('15,5 / —');
    expect(duree(prog({ dureeMois: 12, dureeTexte: '1 an' }))).toBe('12 mois');
    expect(duree(prog({ dureeMois: null, dureeTexte: '1 semestre' }))).toBe('1 semestre');
    expect(duree(prog({ dureeMois: null, dureeTexte: '' }))).toBe('—');
  });

  it('ma moyenne grise un seuil plus haut, jamais un seuil vide', () => {
    expect(seuilAuDessus(prog({ moyenneIndp1Min: 13.5 }), 13)).toBe(true);
    expect(seuilAuDessus(prog({ moyenneIndp1Min: 13.5 }), 13.5)).toBe(false);
    expect(seuilAuDessus(prog({ moyenneIndp1Min: null }), 2)).toBe(false);
    expect(seuilAuDessus(prog({ moyenneIndp1Min: 13.5 }), null)).toBe(false);
  });

  it('année du dernier appel et règles d’exclusion', () => {
    expect(anneeDernierAppel(prog({ anneeReference: '2026-2027' }))).toBe(2026);
    expect(anneeDernierAppel(prog({ anneeReference: null }))).toBeNull();
    expect(estRegleExclusion('Un désistement non justifié … exclut définitivement de tous')).toBe(
      true,
    );
    expect(estRegleExclusion('Un dossier incomplet … considéré comme un refus définitif')).toBe(
      true,
    );
    expect(estRegleExclusion('Stage de formation humaine validé')).toBe(false);
  });
});
