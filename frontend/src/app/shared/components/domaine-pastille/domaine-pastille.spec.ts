import { TestBed } from '@angular/core/testing';
import { DomainePastille } from './domaine-pastille';

async function afficher(entrees: Record<string, unknown>): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(DomainePastille);
  for (const [k, v] of Object.entries(entrees)) fixture.componentRef.setInput(k, v);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('DomainePastille', () => {
  it('disque coloré, icône, puis nom court dessous', async () => {
    const el = await afficher({ domaine: 'cy', nom: 'Cybersécurité' });
    const disque = el.querySelector<HTMLElement>('.disque')!;
    expect(disque.style.getPropertyValue('--c')).toBe('#a1516c');
    expect(disque.querySelector('svg')).toBeTruthy();
    expect(el.querySelector('.nom')?.textContent).toBe('Cyber');
  });

  it('disque seul : nom complet en aria-label', async () => {
    const el = await afficher({ domaine: 'ia', nom: 'IA & Data', mode: 'seul' });
    const disque = el.querySelector('.disque')!;
    expect(disque.getAttribute('role')).toBe('img');
    expect(disque.getAttribute('aria-label')).toBe('IA & Data');
    expect(el.querySelector('.nom')).toBeNull();
  });
});
