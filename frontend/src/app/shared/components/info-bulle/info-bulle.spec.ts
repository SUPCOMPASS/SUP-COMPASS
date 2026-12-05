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

  it('affiche le terme du glossaire et relie sa définition au bouton', async () => {
    const fixture = TestBed.createComponent(InfoBulle);
    fixture.componentRef.setInput('terme', 'ue');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const bouton = el.querySelector('button')!;
    const bulle = el.querySelector('[role="tooltip"]')!;
    expect(bouton.textContent?.trim()).toBe('UE');
    expect(bulle.textContent).toBe('Unité d’enseignement.');
    expect(bouton.getAttribute('aria-describedby')).toBe(bulle.id);
  });

  it('s’ouvre au toucher et se ferme avec Échap', async () => {
    const fixture = TestBed.createComponent(InfoBulle);
    fixture.componentRef.setInput('terme', 'ue');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector('button')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.ib-bulle')!.classList).toContain('ouvert');
    el.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(el.querySelector('.ib-bulle')!.classList).toContain('ferme');
  });
});
