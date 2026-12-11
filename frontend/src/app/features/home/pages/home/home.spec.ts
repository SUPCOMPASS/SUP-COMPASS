import { TestBed } from '@angular/core/testing';
import combinaisons from '../../../../../../../data/v4/combinaisons.json';
import domaines from '../../../../../../../data/v4/domaines.json';
import { testProviders } from '../../../../../testing/test-providers';
import { Combinaison, Domaine } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { Home } from './home';

describe('Home', () => {
  async function afficher(): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: testProviders,
    }).compileComponents();
    const data = TestBed.inject(DataService);
    data.domaines.set(domaines as unknown as Domaine[]);
    data.combinaisons.set(combinaisons as unknown as Combinaison[]);
    data.status.set('ready');
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('en haut : un titre, une phrase et deux boutons', async () => {
    const el = await afficher();
    const boutons = [...el.querySelectorAll('.hero-actions a')].map((a) => a.textContent?.trim());
    expect(boutons).toEqual(['Faire le quiz', 'Explorer les domaines']);
    expect(el.querySelectorAll('.hero p').length).toBe(1);
  });

  it('rosace miniature : les 11 domaines autour de SUP’COM, lien vers la carte', async () => {
    const el = await afficher();
    const visuel = el.querySelector('a.hero-visual')!;
    expect(visuel.getAttribute('href')).toBe('/domaines');
    expect(visuel.querySelectorAll('g.noeud').length).toBe(11);
    expect(visuel.querySelector('.centre text')?.textContent).toContain('SUP’COM');
    expect(visuel.querySelector('[tabindex]')).toBeNull();
  });

  it('Atlas : radar en toile d’araignée à 8 axes', async () => {
    const el = await afficher();
    expect(el.querySelectorAll('.atlas-visual polygon.grille').length).toBe(4);
    expect(el.querySelectorAll('.atlas-visual line.axe').length).toBe(8);
    expect(el.querySelector('.atlas-visual polygon.profil')).toBeTruthy();
  });

  it('domaines mis en avant avec leur pastille', async () => {
    const el = await afficher();
    expect(el.querySelectorAll('app-domain-card app-domaine-pastille').length).toBe(3);
  });
});
