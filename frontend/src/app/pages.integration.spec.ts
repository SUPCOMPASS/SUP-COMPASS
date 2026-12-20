import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import combinaisonsJson from '../../../data/v4/combinaisons.json';
import criteresJson from '../../../data/v4/criteres.json';
import domainesJson from '../../../data/v4/domaines.json';
import ecolesJson from '../../../data/v4/ecoles.json';
import glossaireJson from '../../../data/v4/glossaire.json';
import metiersJson from '../../../data/v4/metiers.json';
import optionsJson from '../../../data/v4/options.json';
import parcoursJson from '../../../data/v4/parcours.json';
import programmesJson from '../../../data/v4/programmes.json';
import quizAtlasJson from '../../../data/v4/quizAtlas.json';
import regionsJson from '../../../data/v4/regions.json';
import secteursJson from '../../../data/v4/secteurs.json';
import sousDomainesJson from '../../../data/v4/sousDomaines.json';
import uesJson from '../../../data/v4/ues.json';
import { testProviders } from '../testing/test-providers';
import {
  Combinaison,
  Critere,
  Domaine,
  Ecole,
  Metier,
  Option,
  Parcours,
  Programme,
  QuizAtlas,
  Region,
  Secteur,
  SousDomaine,
  TermeGlossaire,
  Ue,
} from './core/models/models';
import { DataService } from './core/services/data.service';
import { QuizService } from './core/services/quiz.service';
import { METIERS_NOUVEAUX, estNouveau } from './core/utils/nouveaux';
import { Ecoles } from './features/double-diplome/pages/ecoles/ecoles';
import { FicheEcole } from './features/double-diplome/pages/fiche-ecole/fiche-ecole';
import { FicheProgramme } from './features/double-diplome/pages/fiche-programme/fiche-programme';
import { FicheMetier } from './features/metiers/pages/fiche-metier/fiche-metier';
import { Metiers } from './features/metiers/pages/metiers/metiers';
import { Atlas } from './features/orientation/pages/atlas/atlas';
import { FicheCombinaison } from './features/orientation/pages/fiche-combinaison/fiche-combinaison';
import { FicheDomaine } from './features/orientation/pages/fiche-domaine/fiche-domaine';
import { Quiz } from './features/orientation/pages/quiz/quiz';

/** Données de référence (data/v4) typées comme les réponses de l'API. */
const comme = <T>(json: unknown) => json as T;
const criteres = comme<Critere[]>(criteresJson);
const domaines = comme<Domaine[]>(domainesJson);
const sousDomaines = comme<SousDomaine[]>(sousDomainesJson);
const combinaisons = comme<Combinaison[]>(combinaisonsJson);
const metiers = comme<Metier[]>(metiersJson);
const parcours = comme<Parcours[]>(parcoursJson);
// Le JSON de référence n'a pas les champs propres à la base (rang, date limite) : ajoutés vides au chargement.
const ecoles = comme<Omit<Ecole, 'rangMin' | 'rangMax' | 'deadline'>[]>(ecolesJson);
const programmes = comme<Programme[]>(programmesJson);
const options = comme<Option[]>(optionsJson);
const glossaire = comme<TermeGlossaire[]>(glossaireJson);
const regions = comme<Region[]>(regionsJson);
const secteurs = comme<Secteur[]>(secteursJson);
const ues = comme<Ue[]>(uesJson);
const quizAtlas = comme<QuizAtlas>(quizAtlasJson);

/** Affiche chaque page avec les données de référence (data/v4), comme si l'API avait répondu. */
function chargerDonnees(): void {
  const data = TestBed.inject(DataService);
  data.criteres.set(criteres);
  data.domaines.set(domaines);
  data.sousDomaines.set(sousDomaines);
  data.combinaisons.set(combinaisons);
  data.metiers.set(metiers);
  data.parcours.set(parcours);
  data.ecoles.set(ecoles.map((e) => ({ rangMin: null, rangMax: null, deadline: null, ...e })));
  data.programmes.set(programmes);
  data.options.set(options);
  data.glossaire.set(glossaire);
  data.regions.set(regions);
  data.secteurs.set(secteurs);
  data.ues.set(ues);
  data.quizAtlas.set(quizAtlas);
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
    expect(cartes.length).toBe(domaines.find((d) => d.id === 'ia')!.metiers.length);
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

  it('fiche métier : 4 badges (dont Débutants), « À savoir » et demande par région', async () => {
    const el = await afficher(FicheMetier, { id: 'ia-data-scientist' });
    expect(el.querySelector('h1')?.textContent).toContain('Data scientist');
    expect(el.querySelectorAll('.badges-row app-niveau-badge').length).toBe(4);
    expect(el.querySelectorAll('app-niveau-badge').length).toBe(4 + 8);
    const debutants = el.querySelectorAll('.badges-row .nb')[3]!;
    expect(debutants.textContent).toContain('Débutants');
    expect(debutants.textContent).toContain('faible');
    expect(el.querySelector('.a-savoir')?.textContent).toContain('entrée très encombrée');
  });

  it('niveaux seulement : aucun chiffre dans les badges des pages', async () => {
    const pages: [Type<unknown>, Record<string, unknown>][] = [
      [Metiers, {}],
      [FicheDomaine, { id: 'rt' }],
      [FicheCombinaison, { id: 'ia-cy' }],
      [FicheMetier, { id: 'rt-6g' }],
    ];
    for (const [page, entrees] of pages) {
      TestBed.resetTestingModule();
      const el = await afficher(page, entrees);
      const badges = [...el.querySelectorAll('.nb')].map((b) => b.textContent ?? '');
      expect(badges.length).toBeGreaterThan(0);
      expect(badges.filter((t) => /d/.test(t))).toEqual([]);
    }
  });

  it('explorateur des métiers : les 141 métiers, badge Débutants, repère « nouveau »', async () => {
    const el = await afficher(Metiers);
    expect(metiers.length).toBe(141);
    expect(el.querySelectorAll('app-metier-card').length).toBe(141);
    expect(el.querySelectorAll('app-metier-card .nb').length).toBe(141 * 5);
    const nouveaux = metiers.filter((m) => estNouveau(m.id)).length;
    expect(el.querySelectorAll('.mc-nouveau').length).toBe(nouveaux);
    expect([...METIERS_NOUVEAUX].every((id) => metiers.some((m) => m.id === id))).toBe(true);
    expect(el.querySelector('details.methode summary')?.textContent).toContain(
      'D’où viennent ces niveaux',
    );
  });

  it('explorateur : filtre « Ouverts aux débutants »', async () => {
    TestBed.configureTestingModule({ imports: [Metiers], providers: testProviders });
    chargerDonnees();
    const fixture = TestBed.createComponent(Metiers);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const select = el.querySelector<HTMLSelectElement>('#f-debutants')!;
    select.value = 'fort';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const forts = metiers.filter((m) => m.niveaux.debutants === 'fort').length;
    expect(forts).toBeGreaterThan(0);
    expect(el.querySelectorAll('app-metier-card').length).toBe(forts);
  });

  it('fiche école : une carte par programme, avec ses 3 pastilles', async () => {
    const el = await afficher(FicheEcole, { id: 'telecom-paris' });
    const n = programmes.filter((p) => p.ecoleId === 'telecom-paris').length;
    expect(el.querySelectorAll('app-programme-carte').length).toBe(n);
    expect(el.querySelector('app-programme-carte .pastilles')?.textContent).toContain(
      'Moyenne min.',
    );
  });

  it('fiche programme ENSTA : 5 pastilles, stage d’été, pôles et dernier appel', async () => {
    const el = await afficher(FicheProgramme, { id: 'ensta-paris-mnd' });
    const pastilles = [...el.querySelectorAll('.essentiel .pastille dd')].map((x) =>
      x.textContent?.trim(),
    );
    expect(pastilles).toEqual([
      '2 au maximum',
      'INDP1 ≥ 13,5 · S3 ≥ 13,25',
      '750',
      "Mi-mars (session d'information fin février)",
      '1 semestre (S5, 1er semestre 2026-2027) ; 30 ECTS au moins à valider',
    ]);
    expect(el.querySelector('.stage')?.textContent).toContain('obligatoire');
    expect(el.textContent).toContain('Calendrier du dernier appel (2026)');
    expect(el.querySelector('.prochain')?.textContent).toContain('2027');
    const ensta = programmes.find((p) => p.id === 'ensta-paris-mnd');
    expect(el.querySelectorAll('.etiquette.pole').length).toBe(
      ensta!.filieres.filter((f) => f.groupe).length,
    );
  });

  it('fiche programme : une valeur absente s’affiche « — », jamais masquée', async () => {
    const el = await afficher(FicheProgramme, { id: 'esigelec-dd-master' });
    const pastilles = [...el.querySelectorAll('.essentiel .pastille')];
    expect(pastilles.length).toBe(5);
    expect(
      pastilles.filter((x) => x.querySelector('dd')?.textContent?.trim() === '—').length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('INP Toulouse : plus sous Embarqué ni Signal-Image, toujours sous IoT', async () => {
    for (const id of ['em', 'sm']) {
      expect((await afficher(FicheDomaine, { id })).textContent).not.toContain('Toulouse INP');
      TestBed.resetTestingModule();
    }
    expect((await afficher(FicheDomaine, { id: 'iot' })).textContent).toContain('Toulouse INP');
  });

  it('fiche programme Trente : 12 mois', async () => {
    const el = await afficher(FicheProgramme, { id: 'unitn-dd' });
    expect(el.querySelectorAll('.essentiel .pastille dd')[4]?.textContent?.trim()).toBe('12 mois');
  });

  it('double diplôme : frise « Quand candidater ? » et moyennes qui grisent sans masquer', async () => {
    TestBed.configureTestingModule({ imports: [Ecoles], providers: testProviders });
    chargerDonnees();
    const fixture = TestBed.createComponent(Ecoles);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const tous = programmes;
    const avecMois = tous.filter((p) => p.moisLancementAppel).length;
    expect(el.querySelectorAll('.mois a.point').length).toBe(avecMois);
    expect(el.querySelectorAll('.liste-inconnus a').length).toBe(tous.length - avecMois);
    expect(el.querySelector('.mois > li')?.textContent).toContain('Sep');

    for (const [id, valeur] of [
      ['#ma-indp1', '14'],
      ['#ma-s3', '13'],
    ]) {
      const champ = el.querySelector<HTMLInputElement>(id)!;
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    expect(el.querySelector('.generale')?.textContent).toContain('13,67');
    const grisees = [...el.querySelectorAll('app-programme-carte.grise a.lien')].map((a) =>
      a.getAttribute('href'),
    );
    // INDP1 14, S3 13, générale 13,67 : grisés si un seuil utilisé par l'école n'est pas atteint
    // (Télécom Paris et SudParis INDP1 15,5 ; CentraleSupélec générale 13,75 ; Trente et ENSTA S3 13,25).
    // Rennes (13 / 13 / 13,25) et les programmes sans seuil restent normaux.
    expect(grisees).toEqual(
      [
        'telecom-paris-dd',
        'telecom-sudparis-dd',
        'centralesupelec-dd',
        'unitn-dd',
        'ensta-paris-mnd',
      ].map((id) => `/double-diplome/programme/${id}`),
    );
    expect(el.querySelectorAll('app-programme-carte').length).toBe(tous.length);
  });

  it('quiz : 16 affirmations puis l’écran des ambitions', async () => {
    const el = await afficher(Quiz);
    expect(el.textContent).toContain('Question 1 sur 16');
    expect(el.querySelector('.conseil')?.textContent).toContain('Utilise toute l’échelle');
  });

  it('Atlas pré-rempli : résultat avec lien vers la fiche, ambitions repliées', async () => {
    TestBed.configureTestingModule({ imports: [Atlas], providers: testProviders });
    chargerDonnees();
    TestBed.inject(QuizService).enregistrer(
      {
        materiel: 1.5,
        maths: 5,
        equipe: 3,
        concret: 2.5,
        code: 4.5,
        creativite: 4.5,
        rigueur: 3.5,
        recherche: 4.5,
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

  it('Atlas : 8 points déplaçables sur le radar (clavier : flèches, Début, Fin)', async () => {
    TestBed.configureTestingModule({ imports: [Atlas], providers: testProviders });
    chargerDonnees();
    const fixture = TestBed.createComponent(Atlas);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const poignees = el.querySelectorAll<SVGGElement>('svg.radar g.poignee[role="slider"]');
    expect(poignees.length).toBe(8);
    const maths = poignees[1];
    const curseur = el.querySelectorAll<HTMLInputElement>('.slider-group input[type="range"]')[1];
    maths.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    await fixture.whenStable();
    expect(maths.getAttribute('aria-valuenow')).toBe('5');
    expect(curseur.value).toBe('5');
    maths.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await fixture.whenStable();
    expect(maths.getAttribute('aria-valuenow')).toBe('4.5');
  });
});
