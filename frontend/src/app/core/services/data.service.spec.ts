import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { testProviders } from '../../../testing/test-providers';
import { DataService } from './data.service';

const API = 'http://localhost:3000/api';
const RESSOURCES = [
  'criteres',
  'domaines',
  'sous-domaines',
  'combinaisons',
  'metiers',
  'parcours',
  'ecoles',
  'programmes',
  'options',
  'glossaire',
  'regions',
  'secteurs',
  'quiz',
  'ues',
];

describe('DataService', () => {
  let service: DataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testProviders });
    service = TestBed.inject(DataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Répond aux requêtes du chargement initial. */
  function repondre(
    domaines: unknown[] = [{ id: 'ia', nom: 'IA & Data' }],
    autres: Record<string, unknown> = {},
  ): void {
    const reponses: Record<string, unknown> = { domaines, quiz: {}, ...autres };
    for (const r of RESSOURCES) http.expectOne(`${API}/${r}`).flush(reponses[r] ?? []);
  }

  it('charge tous les contenus et passe à « ready »', async () => {
    expect(service.status()).toBe('loading');
    const chargement = service.load();
    repondre();
    await chargement;
    expect(service.status()).toBe('ready');
    expect(service.domaines.get('ia')?.nom).toBe('IA & Data');
  });

  it('donne le nom d’une UE et d’une option à partir de leur code', async () => {
    const chargement = service.load();
    repondre(undefined, {
      ues: [{ code: 'MDI03-01', intitule: 'Eléments des sciences de données' }],
      options: [{ id: 'sia', sigle: 'SIA', nom: 'Smart Image Applications' }],
      quiz: { ambitions: { items: [{ id: 'amb-ia', domaineId: 'ia' }] } },
    });
    await chargement;
    expect(service.nomUe('MDI03-01')).toBe('Eléments des sciences de données');
    expect(service.nomUe('XXX')).toBe('XXX');
    expect(service.nomOption('SIA')).toBe('Smart Image Applications');
    expect(service.ambitions().map((a) => a.id)).toEqual(['amb-ia']);
  });

  it('passe à « error » avec un message clair si l’API ne répond pas', async () => {
    const chargement = service.load();
    for (const r of RESSOURCES)
      http.expectOne(`${API}/${r}`).error(new ProgressEvent('error'), { status: 0 });
    await chargement;
    expect(service.status()).toBe('error');
    expect(service.error()).toContain('Le serveur ne répond pas');
  });

  it('crée un élément (POST) puis met à jour la copie locale', async () => {
    const chargement = service.load();
    repondre([]);
    await chargement;

    const creation = service.save('domaines', { id: 'rf', nom: 'Radiofréquences' }, true);
    const req = http.expectOne(`${API}/admin/domaines`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'rf', nom: 'Radiofréquences' });
    await creation;
    expect(service.domaines.items().map((d) => d.id)).toEqual(['rf']);
  });
});
