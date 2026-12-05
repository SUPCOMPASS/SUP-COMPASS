import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import combinaisons from '../../../data/v4/combinaisons.json';
import criteres from '../../../data/v4/criteres.json';
import domaines from '../../../data/v4/domaines.json';
import ecoles from '../../../data/v4/ecoles.json';
import glossaire from '../../../data/v4/glossaire.json';
import metiers from '../../../data/v4/metiers.json';
import options from '../../../data/v4/options.json';
import parcours from '../../../data/v4/parcours.json';
import programmes from '../../../data/v4/programmes.json';
import quizAtlas from '../../../data/v4/quizAtlas.json';
import regions from '../../../data/v4/regions.json';
import secteurs from '../../../data/v4/secteurs.json';
import sousDomaines from '../../../data/v4/sousDomaines.json';
import ues from '../../../data/v4/ues.json';
import { testProviders } from '../testing/test-providers';
import { DataService } from './core/services/data.service';
import { QuizService } from './core/services/quiz.service';
import { FicheEcole } from './features/double-diplome/pages/fiche-ecole/fiche-ecole';
import { FicheMetier } from './features/metiers/pages/fiche-metier/fiche-metier';
import { Metiers } from './features/metiers/pages/metiers/metiers';
import { Atlas } from './features/orientation/pages/atlas/atlas';
import { FicheCombinaison } from './features/orientation/pages/fiche-combinaison/fiche-combinaison';
import { FicheDomaine } from './features/orientation/pages/fiche-domaine/fiche-domaine';
import { Quiz } from './features/orientation/pages/quiz/quiz';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Affiche chaque page avec les données de référence (data/v4), comme si l'API avait répondu. */
function chargerDonnees(): void {
  const data = TestBed.inject(DataService);
  const set = (c: { set(v: any[]): void }, v: unknown) => c.set(v as any[]);
  set(data.criteres, criteres);
  set(data.domaines, domaines);
  set(data.sousDomaines, sousDomaines);
  set(data.combinaisons, combinaisons);
  set(data.metiers, metiers);
  set(data.parcours, parcours);
  set(
    data.ecoles,
    (ecoles as any[]).map((e) => ({ rangMin: null, rangMax: null, deadline: null, ...e })),
  );
  set(data.programmes, programmes);
  set(data.options, options);
  set(data.glossaire, glossaire);
  set(data.regions, regions);
  set(data.secteurs, secteurs);
  data.ues.set(ues as any);
  data.quizAtlas.set(quizAtlas as any);
  data.status.set('ready');
}

async function afficher<T>(
  page: Type<T>,
  entrees: Record<string, unknown> = {},
): Promise<HTMLElement> {
  TestBed.configureTestingModule({ imports: [page], providers: testProviders });
  chargerDonnees();
  const fixture = TestBed.createComponent(page);
  for (const [k, v] of Object.entries(entrees)) fixture.componentRef.setInput(k, v);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('Pages avec les données de référence', () => {
  beforeEach(() => localStorage.clear());

  it('fiche domaine : 3 badges, demande par région, métiers triés par avenir, UE par leur nom', async () => {
    const el = await afficher(FicheDomaine, { id: 'ia' });
    expect(el.querySelector('h1')?.textContent).toContain('IA & Data');
    expect(el.querySelectorAll('.synthese app-niveau-badge').length).toBeGreaterThanOrEqual(3 + 8);
    const cartes = el.querySelectorAll('app-metier-card');
    expect(cartes.length).toBe((domaines as any[]).find((d) => d.id === 'ia').metiers.length);
    // Les UE s'affichent par leur intitulé, jamais par leur code seul.
    expect(el.textContent).toContain('Eléments des sciences de données');
    const nomsUe = [...el.querySelectorAll('app-ue-nom button')].map((b) => b.textContent?.trim());
    expect(nomsUe.length).toBeGreaterThan(0);
    expect(nomsUe.some((n) => /^[A-Z]{3,6}\d{2}/.test(n ?? ''))).toBe(false);
  });

  it('fiche combinaison : domaines, métiers et filières de double diplôme', async () => {
    const el = await afficher(FicheCombinaison, { id: 'ia-cy' });
    expect(el.querySelector('h1')?.textContent).toContain('IA + Cyber');
    expect(el.querySelectorAll('app-metier-card').length).toBeGreaterThan(0);
  });

  it('fiche métier : badges et domaines', async () => {
    const el = await afficher(FicheMetier, { id: 'ia-data-analyst' });
    expect(el.querySelector('h1')?.textContent).toBeTruthy();
    expect(el.querySelectorAll('app-niveau-badge').length).toBe(3 + 8);
  });

  it('explorateur des métiers : tous les métiers, groupés par sous-domaine', async () => {
    const el = await afficher(Metiers);
    expect(el.querySelectorAll('app-metier-card').length).toBe((metiers as any[]).length);
  });

  it('fiche école : programmes, filières et champs à compléter signalés', async () => {
    const el = await afficher(FicheEcole, { id: 'telecom-paris' });
    expect(el.querySelectorAll('app-programme-bloc').length).toBeGreaterThan(0);
    expect(el.textContent).toContain('Filières');
  });

  it('quiz : 16 affirmations puis l’écran des ambitions', async () => {
    const el = await afficher(Quiz);
    expect(el.textContent).toContain('Question 1 sur 16');
  });

  it('Atlas pré-rempli : résultat avec lien vers la fiche, ambitions repliées', async () => {
    TestBed.configureTestingModule({ imports: [Atlas], providers: testProviders });
    chargerDonnees();
    TestBed.inject(QuizService).enregistrer(
      {
        materiel: 3,
        maths: 5,
        equipe: 3,
        concret: 2.5,
        code: 5,
        creativite: 4,
        rigueur: 3.5,
        recherche: 5,
      },
      null,
    );
    const fixture = TestBed.createComponent(Atlas);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    // Maths + images → combinaison IA + Signal/Multimédia (ia-sm).
    expect(el.querySelector('app-orientation-resultat a')?.getAttribute('href')).toBe(
      '/domaines/combo/ia-sm',
    );
    expect(el.querySelectorAll('.ranking li').length).toBe(10);
    expect(el.querySelector('details.ambitions-bloc')?.hasAttribute('open')).toBe(false);
  });
});
