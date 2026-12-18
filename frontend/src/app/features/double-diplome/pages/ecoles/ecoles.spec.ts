import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Ecole, Programme } from '../../../../core/models/models';
import { testProviders } from '../../../../../testing/test-providers';
import { Ecoles, filtrerProgrammes, lireMoyenne } from './ecoles';

describe('Ecoles', () => {
  let component: Ecoles;
  let fixture: ComponentFixture<Ecoles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Ecoles],
      providers: testProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(Ecoles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('filtrerProgrammes', () => {
  const ecole = (id: string, rangMin: number | null, rangMax: number | null) =>
    ({ id, pays: 'France', rangMin, rangMax }) as Ecole;
  const programme = (ecoleId: string) =>
    ({ id: `${ecoleId}-dd`, ecoleId, type: 'DD', domaines: ['ia'] }) as unknown as Programme;
  const ecoles = new Map([
    ['a', ecole('a', 1, 15)],
    ['b', ecole('b', null, null)],
    ['c', ecole('c', 20, null)],
  ]);
  const programmes = [programme('a'), programme('b'), programme('c')];
  const tous = { pays: 'all', type: 'all', domaine: 'all' };

  it('filtre par rang de l’école : un rang inconnu (null) ne masque jamais', () => {
    const ids = (rang: number) =>
      filtrerProgrammes(programmes, ecoles, { ...tous, rang }).map((p) => p.ecoleId);
    expect(ids(18)).toEqual(['b']);
    expect(ids(25)).toEqual(['b', 'c']);
    expect(ids(NaN)).toEqual(['a', 'b', 'c']);
  });

  it('filtre par type et par domaine du programme', () => {
    expect(filtrerProgrammes(programmes, ecoles, { ...tous, type: 'MND', rang: NaN })).toEqual([]);
    expect(filtrerProgrammes(programmes, ecoles, { ...tous, domaine: 'cy', rang: NaN })).toEqual(
      [],
    );
  });

  it('lit la moyenne saisie (virgule ou point), sinon rien n’est grisé', () => {
    expect(lireMoyenne('13,5')).toBe(13.5);
    expect(lireMoyenne(' 14.25 ')).toBe(14.25);
    expect(lireMoyenne('')).toBeNull();
    expect(lireMoyenne('abc')).toBeNull();
    expect(lireMoyenne('25')).toBeNull();
  });
});
