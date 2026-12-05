import { TestBed } from '@angular/core/testing';
import { testProviders } from '../../../testing/test-providers';
import { DataService } from './data.service';
import { GlossaireService } from './glossaire.service';

describe('GlossaireService', () => {
  it('donne la définition courte et le sens d’un niveau', () => {
    TestBed.configureTestingModule({ providers: testProviders });
    TestBed.inject(DataService).glossaire.set([
      {
        id: 'risque',
        terme: 'Risque IA',
        categorie: 'indicateur',
        court: 'Part des tâches automatisables.',
        detail: '',
        niveaux: { fort: 'Beaucoup de tâches automatisables.' },
      },
    ]);
    const g = TestBed.inject(GlossaireService);
    expect(g.court('risque')).toBe('Part des tâches automatisables.');
    expect(g.sensNiveau('risque', 'fort')).toBe('Beaucoup de tâches automatisables.');
    expect(g.sensNiveau('risque', 'faible')).toBe('');
    expect(g.court('inconnu')).toBe('');
  });
});
