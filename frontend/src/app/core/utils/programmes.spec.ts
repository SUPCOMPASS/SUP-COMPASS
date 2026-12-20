import { Programme } from '../models/models';
import {
  anneeDernierAppel,
  duree,
  estRegleExclusion,
  moyennesMin,
  placerSurFrise,
  moyenneGenerale,
  rangMoisAppel,
  sousUnSeuil,
  texte,
} from './programmes';

const prog = (p: Partial<Programme>) =>
  ({ moyenneIndp1Min: null, moyenneS3Min: null, moyenneGeneraleMin: null, ...p }) as Programme;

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
    expect(moyennesMin(prog({ moyenneIndp1Min: 15.5 }))).toBe('INDP1 ≥ 15,5');
    expect(moyennesMin(prog({ moyenneGeneraleMin: 13.75 }))).toBe('Générale ≥ 13,75');
    expect(
      moyennesMin(prog({ moyenneIndp1Min: 13, moyenneS3Min: 13, moyenneGeneraleMin: 13.25 })),
    ).toBe('INDP1 ≥ 13 · S3 ≥ 13 · Générale ≥ 13,25');
    expect(duree(prog({ dureeMois: 12, dureeTexte: '1 an' }))).toBe('12 mois');
    expect(duree(prog({ dureeMois: null, dureeTexte: '1 semestre' }))).toBe('1 semestre');
    expect(duree(prog({ dureeMois: null, dureeTexte: '' }))).toBe('—');
  });

  it('mes moyennes : seuls les seuils de l’école comptent, un seuil vide ne grise jamais', () => {
    const m = { indp1: 14, s3: 13 };
    expect(moyenneGenerale(m)!.toFixed(2)).toBe('13.67');
    const rennes = prog({ moyenneIndp1Min: 13, moyenneS3Min: 13, moyenneGeneraleMin: 13.25 });
    const centrale = prog({ moyenneGeneraleMin: 13.75 });
    const sudparis = prog({ moyenneIndp1Min: 15.5 });
    expect(sousUnSeuil(rennes, m)).toBe(false);
    expect(sousUnSeuil(centrale, m)).toBe(true);
    expect(sousUnSeuil(sudparis, m)).toBe(true);
    expect(sousUnSeuil(prog({}), { indp1: 2, s3: 2 })).toBe(false);
    // Sans S3, seul le seuil INDP1 compte.
    expect(sousUnSeuil(centrale, { indp1: 10, s3: null })).toBe(false);
    expect(sousUnSeuil(rennes, { indp1: 12, s3: null })).toBe(true);
    expect(sousUnSeuil(rennes, { indp1: null, s3: null })).toBe(false);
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
