import { TestBed } from '@angular/core/testing';
import combinaisonsJson from '../../../../../../../data/v4/combinaisons.json';
import domainesJson from '../../../../../../../data/v4/domaines.json';
import { testProviders } from '../../../../../testing/test-providers';
import { Combinaison, Domaine } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { Domaines } from './domaines';

describe('Domaines (carte circulaire)', () => {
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
  const noeud = (el: HTMLElement, nom: string) =>
    [...el.querySelectorAll<SVGGElement>('g.noeud')].find((g) =>
      g.getAttribute('aria-label')?.startsWith(nom),
    )!;

  it('11 domaines focusables ; au repos, les cordes sans Management', async () => {
    const el: HTMLElement = (await creer()).nativeElement;
    const noeuds = el.querySelectorAll('g.noeud');
    expect(noeuds.length).toBe(11);
    expect([...noeuds].every((n) => n.getAttribute('tabindex') === '0')).toBe(true);
    expect(el.querySelectorAll('path.corde').length).toBe(35 - 10);
    expect(el.querySelectorAll('path.corde.management').length).toBe(0);
  });

  it('clic sur un domaine : ses cordes s’allument, le panneau le résume', async () => {
    const fixture = await creer();
    const el: HTMLElement = fixture.nativeElement;
    noeud(el, 'IA & Data').dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    const ia = (combinaisonsJson as { domaines: string[] }[]).filter((c) =>
      c.domaines.includes('ia'),
    ).length;
    expect(el.querySelectorAll('path.corde.on').length).toBe(ia);
    expect(el.querySelector('.preview-titre')?.textContent).toContain('IA & Data');
    expect(el.querySelectorAll('g.noeud.dim').length).toBeGreaterThan(0);
  });

  it('Management : ses 10 liens n’apparaissent que quand on le choisit', async () => {
    const fixture = await creer();
    const el: HTMLElement = fixture.nativeElement;
    noeud(el, 'Management').dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(el.querySelectorAll('path.corde.management.on').length).toBe(10);
  });

  it('clic sur une corde : la combinaison s’allume et le panneau la résume, avec sa fiche', async () => {
    const fixture = await creer();
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector('path.zone')!.dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    expect(el.querySelectorAll('path.corde.choisie').length).toBe(1);
    expect(el.querySelectorAll('g.noeud.on').length).toBe(2);
    expect(el.querySelectorAll('g.noeud.dim').length).toBe(9);
    const lien = el.querySelector('.preview-card a.btn')!.getAttribute('href');
    expect(lien).toMatch(/^\/domaines\/combo\//);
    // Un des deux domaines, depuis le panneau : son résumé remplace celui de la combinaison.
    el.querySelector<HTMLButtonElement>('.preview-card button.choix')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.preview-card a.btn')!.getAttribute('href')).toMatch(
      /^\/domaines\/domaine\//,
    );
    expect(el.querySelectorAll('path.corde.choisie').length).toBe(0);
  });

  it('panneau d’un domaine : une combinaison de la liste se résume sans quitter la carte', async () => {
    const fixture = await creer();
    const el: HTMLElement = fixture.nativeElement;
    noeud(el, 'Cybersécurité').dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.preview-card button.choix')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.preview-card .tag')!.textContent).toContain('Combinaison');
    expect(el.querySelectorAll('path.corde.choisie').length).toBe(1);
  });

  it('clavier : Entrée choisit, Échap désélectionne', async () => {
    const fixture = await creer();
    const el: HTMLElement = fixture.nativeElement;
    const cy = noeud(el, 'Cybersécurité');
    cy.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(cy.getAttribute('aria-pressed')).toBe('true');
    cy.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(el.querySelectorAll('path.corde.on').length).toBe(0);
  });
});
