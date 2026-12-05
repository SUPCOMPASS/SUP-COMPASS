import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Ecole } from '../../../../core/models/models';
import { testProviders } from '../../../../../testing/test-providers';
import { Ecoles, filtrerEcoles } from './ecoles';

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

describe('filtrerEcoles', () => {
  const ecole = (id: string, rangMin: number | null, rangMax: number | null) =>
    ({ id, pays: 'France', types: ['DD'], domaines: ['ia'], rangMin, rangMax }) as Ecole;
  const tous = { pays: 'all', type: 'all', domaine: 'all' };

  it('un rang hors bornes masque l’école ; un rang inconnu (null) ne la masque jamais', () => {
    const ecoles = [ecole('a', 1, 15), ecole('b', null, null), ecole('c', 20, null)];
    expect(filtrerEcoles(ecoles, { ...tous, rang: 18 }).map((e) => e.id)).toEqual(['b']);
    expect(filtrerEcoles(ecoles, { ...tous, rang: 25 }).map((e) => e.id)).toEqual(['b', 'c']);
    expect(filtrerEcoles(ecoles, { ...tous, rang: NaN }).length).toBe(3);
  });

  it('filtre par type et par domaine', () => {
    const ecoles = [ecole('a', null, null)];
    expect(filtrerEcoles(ecoles, { ...tous, type: 'MND', rang: NaN })).toEqual([]);
    expect(filtrerEcoles(ecoles, { ...tous, domaine: 'cy', rang: NaN })).toEqual([]);
  });
});
