import { TestBed } from '@angular/core/testing';
import { Logo } from './logo';

describe('Logo', () => {
  it('rose des vents (nord orange) et nom, décoratif pour les lecteurs d’écran', async () => {
    const fixture = TestBed.createComponent(Logo);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('polygon').length).toBe(8);
    expect(el.querySelector('polygon.nord')).not.toBeNull();
    expect(el.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.textContent!.trim()).toBe('SUP’COMPASS');
  });

  it('fond sombre et icône seule', async () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.componentRef.setInput('fond', 'sombre');
    fixture.componentRef.setInput('iconeSeule', true);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.classList).toContain('sombre');
    expect(el.querySelector('.nom')).toBeNull();
  });
});
