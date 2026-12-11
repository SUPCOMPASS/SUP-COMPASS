import { TestBed } from '@angular/core/testing';
import domainesJson from '../../../../../../../data/v4/domaines.json';
import { testProviders } from '../../../../../testing/test-providers';
import { Domaine } from '../../../../core/models/models';
import { Orientation } from '../../../../core/utils/matching';
import { OrientationResultat } from './orientation-resultat';

const ia = (domainesJson as unknown as Domaine[]).find((d) => d.id === 'ia')!;

describe('OrientationResultat', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [OrientationResultat], providers: testProviders }),
  );

  async function afficher(orientation: Orientation, prudent = false) {
    const fixture = TestBed.createComponent(OrientationResultat);
    fixture.componentRef.setInput('orientation', orientation);
    fixture.componentRef.setInput('prudent', prudent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('signale des réponses très prudentes', async () => {
    const el = await afficher({ type: 'domaine', id: 'ia', domaine: ia }, true);
    expect(el.querySelector('.note-prudence')?.textContent).toContain('très prudentes');
  });

  it('pas de note pour des réponses franches', async () => {
    const el = await afficher({ type: 'domaine', id: 'ia', domaine: ia });
    expect(el.querySelector('.note-prudence')).toBeNull();
  });

  it('garde le message des réponses toutes égales', async () => {
    const el = await afficher({ type: 'uniforme' }, true);
    expect(el.textContent).toContain('Réponses trop uniformes');
    expect(el.querySelector('.note-prudence')).toBeNull();
  });
});
