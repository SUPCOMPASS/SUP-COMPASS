import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import combinaisonsJson from '../../../../../../../data/v4/combinaisons.json';
import domainesJson from '../../../../../../../data/v4/domaines.json';
import { testProviders } from '../../../../../testing/test-providers';
import { Combinaison, Domaine } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { Domaines } from './domaines';

describe('Domaines (carte)', () => {
  async function creer() {
    await TestBed.configureTestingModule({
      imports: [Domaines],
      providers: testProviders,
    }).compileComponents();
    const data = TestBed.inject(DataService);
    data.domaines.set(domainesJson as unknown as Domaine[]);
    data.combinaisons.set(combinaisonsJson as unknown as Combinaison[]);
    data.status.set('ready');
    const fixture = TestBed.createComponent(Domaines);
    await fixture.whenStable();
    return fixture;
  }

  it('affiche les 11 domaines et une flèche par combinaison, sans métier', async () => {
    const el: HTMLElement = (await creer()).nativeElement;
    expect(el.querySelectorAll('g.node').length).toBe(11);
    expect(el.querySelectorAll('path.lien').length).toBe(35);
    expect(el.querySelectorAll('path.lien.passerelle').length).toBe(10);
  });

  it('1er clic : met en avant les combinaisons ; 2e clic : ouvre la fiche', async () => {
    const fixture = await creer();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const el: HTMLElement = fixture.nativeElement;
    const ia = [...el.querySelectorAll<SVGGElement>('g.node')].find((g) =>
      g.getAttribute('aria-label')?.includes('IA & Data'),
    )!;
    ia.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(el.querySelectorAll('path.lien.on').length).toBeGreaterThan(0);
    expect(navigate).not.toHaveBeenCalled();
    ia.dispatchEvent(new MouseEvent('click'));
    expect(navigate).toHaveBeenCalledWith(['/domaines/domaine', 'ia']);
  });
});
