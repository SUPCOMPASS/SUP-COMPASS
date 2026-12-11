import { TestBed } from '@angular/core/testing';
import { EcoleVisuel } from './ecole-visuel';

describe('EcoleVisuel', () => {
  async function creer(photo: string | null, format: 'bandeau' | 'vignette' = 'bandeau') {
    const fixture = TestBed.createComponent(EcoleVisuel);
    fixture.componentRef.setInput('ecole', {
      nom: 'Télécom Paris',
      photo,
      photoCredit: photo ? 'Auteur, CC BY 4.0' : null,
    });
    fixture.componentRef.setInput('format', format);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche la photo du site avec son crédit sur le bandeau', async () => {
    const el = await creer('assets/ecoles/telecom-paris.jpg');
    expect(el.querySelector('img')!.getAttribute('src')).toBe('/assets/ecoles/telecom-paris.jpg');
    expect(el.querySelector('figcaption')!.textContent).toContain('CC BY 4.0');
  });

  it('vignette : image décorative, sans crédit', async () => {
    const el = await creer('https://exemple.fr/a.jpg', 'vignette');
    expect(el.querySelector('img')!.getAttribute('alt')).toBe('');
    expect(el.querySelector('figcaption')).toBeNull();
  });

  it('sans photo : visuel neutre avec les initiales', async () => {
    const el = await creer(null);
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('.neutre')!.textContent!.trim()).toBe('TP');
  });
});
