import { TestBed } from '@angular/core/testing';
import { testProviders } from '../../../../testing/test-providers';
import { DataService } from '../../../core/services/data.service';
import { InfoBulle } from './info-bulle';

describe('InfoBulle', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InfoBulle], providers: testProviders });
    TestBed.inject(DataService).glossaire.set([
      { id: 'ue', terme: 'UE', categorie: 'formation', court: 'Unité d’enseignement.', detail: '' },
    ]);
  });

  async function creer() {
    const fixture = TestBed.createComponent(InfoBulle);
    fixture.componentRef.setInput('terme', 'ue');
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('affiche le terme du glossaire et relie sa définition au bouton', async () => {
    const { el } = await creer();
    const bouton = el.querySelector('button')!;
    const bulle = el.querySelector('[role="tooltip"]')!;
    expect(bouton.textContent?.trim()).toBe('UE');
    expect(bulle.textContent).toBe('Unité d’enseignement.');
    expect(bouton.getAttribute('aria-describedby')).toBe(bulle.id);
  });

  it('fermée, l’infobulle n’occupe aucune place ; couche supérieure (popover)', async () => {
    const { el } = await creer();
    const bulle = el.querySelector<HTMLElement>('.ib-bulle')!;
    expect(bulle.classList).not.toContain('ouvert');
    expect(bulle.getAttribute('popover')).toBe('manual');
  });

  it('s’ouvre au survol, reste dans l’écran, se ferme quand la souris part', async () => {
    const { fixture, el } = await creer();
    el.querySelector('.ib')!.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    const bulle = el.querySelector<HTMLElement>('.ib-bulle')!;
    expect(bulle.classList).toContain('ouvert');
    expect(parseInt(bulle.style.left, 10)).toBeGreaterThanOrEqual(8);
    el.querySelector('.ib')!.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();
    expect(bulle.classList).not.toContain('ouvert');
  });

  it('au toucher : reste ouverte, 2e toucher ou Échap la ferme', async () => {
    const { fixture, el } = await creer();
    const bouton = el.querySelector('button')!;
    const bulle = el.querySelector<HTMLElement>('.ib-bulle')!;
    bouton.click();
    el.querySelector('.ib')!.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();
    expect(bulle.classList).toContain('ouvert');
    bouton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(bulle.classList).not.toContain('ouvert');
  });
});
