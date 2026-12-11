import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Ambition,
  Combinaison,
  Critere,
  Domaine,
  Ecole,
  Ee,
  Metier,
  MetierDetail,
  Option,
  Parcours,
  Programme,
  QuizAtlas,
  Region,
  Secteur,
  SousDomaine,
  TermeGlossaire,
  Ue,
} from '../models/models';
import { ApiService } from './api.service';
import { Collection } from '../utils/collection';

/** Ressources de contenu (listes) servies par l'API. */
export type Ressource =
  | 'criteres'
  | 'domaines'
  | 'sousDomaines'
  | 'combinaisons'
  | 'metiers'
  | 'parcours'
  | 'ecoles'
  | 'programmes'
  | 'options'
  | 'glossaire'
  | 'regions'
  | 'secteurs'
  | 'ees';
export type LoadStatus = 'loading' | 'ready' | 'error';

type Row = { id: string };

/** Ressources modifiables dans l'espace admin (routes /api/admin/<nom>). */
export type RessourceAdmin =
  'domaines' | 'combinaisons' | 'metiers' | 'parcours' | 'ecoles' | 'programmes' | 'glossaire';

/** Chemin de l'API d'une ressource (par défaut son nom). */
const CHEMINS: Partial<Record<Ressource, string>> = { sousDomaines: 'sous-domaines' };
const chemin = (r: Ressource) => `/${CHEMINS[r] ?? r}`;

/** Suppressions qui changent d'autres listes (cascade, champs calculés) : on recharge tout. */
const RECHARGER_APRES_SUPPRESSION: RessourceAdmin[] = [
  'domaines',
  'combinaisons',
  'metiers',
  'ecoles',
  'programmes',
];

/** Ressources chargées au démarrage (les autres, plus lourdes, à la demande). */
const INITIALES = [
  'criteres',
  'domaines',
  'sousDomaines',
  'combinaisons',
  'metiers',
  'parcours',
  'ecoles',
  'programmes',
  'options',
  'glossaire',
  'regions',
  'secteurs',
] as const satisfies readonly Ressource[];

/**
 * Source de vérité des contenus (domaines, métiers, écoles…), chargés depuis l'API.
 * Les pages lisent les collections (signaux) ; l'espace admin écrit via save() / remove()
 * (routes /api/admin, réservées au rôle admin).
 */
@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly api = inject(ApiService);

  readonly criteres = new Collection<Critere>();
  readonly domaines = new Collection<Domaine>();
  readonly sousDomaines = new Collection<SousDomaine>();
  readonly combinaisons = new Collection<Combinaison>();
  readonly metiers = new Collection<Metier>();
  readonly parcours = new Collection<Parcours>();
  readonly ecoles = new Collection<Ecole>();
  readonly programmes = new Collection<Programme>();
  readonly options = new Collection<Option>();
  readonly glossaire = new Collection<TermeGlossaire>();
  readonly regions = new Collection<Region>();
  readonly secteurs = new Collection<Secteur>();
  /** UE du plan d'études (chargées au démarrage : leurs noms s'affichent partout). Clé : le code. */
  readonly ues = signal<Ue[]>([]);
  /** Éléments d'enseignement : chargés à la demande (chargerEes). */
  readonly ees = new Collection<Ee>();

  /** Quiz de l'Atlas des compétences (affirmations, échelle, ambitions). */
  readonly quizAtlas = signal<QuizAtlas | null>(null);
  /** Les 11 ambitions (un thème par domaine), dans l'ordre du profil d'ambitions des domaines. */
  readonly ambitions = computed<Ambition[]>(() => this.quizAtlas()?.ambitions.items ?? []);

  private readonly uesParCode = computed(() => new Map(this.ues().map((u) => [u.code, u])));
  private readonly optionsParSigle = computed(
    () => new Map(this.options.items().map((o) => [o.sigle, o])),
  );

  /** État du chargement initial ('loading' aussi pendant le rendu serveur : les pages affichent un squelette). */
  readonly status = signal<LoadStatus>('loading');
  readonly error = signal('');

  private enCours: Promise<void> | null = null;
  private eesEnCours: Promise<void> | null = null;

  /** Charge (ou recharge) les contenus principaux en parallèle. */
  load(): Promise<void> {
    this.enCours ??= this.chargerTout().finally(() => (this.enCours = null));
    return this.enCours;
  }

  /** Charge une fois les éléments d'enseignement (EE). */
  chargerEes(): Promise<void> {
    this.eesEnCours ??= this.api.get<Ee[]>('/ees').then(
      (ees) => this.ees.set(ees),
      (e) => {
        this.eesEnCours = null;
        throw e;
      },
    );
    return this.eesEnCours;
  }

  /** Fiche complète d'un métier (avec les éléments de méthode, absents de la liste). */
  chargerMetier(id: string): Promise<MetierDetail> {
    return this.api.get<MetierDetail>(`/metiers/${encodeURIComponent(id)}`);
  }

  ue(code: string): Ue | undefined {
    return this.uesParCode().get(code);
  }

  /** Nom d'une UE à afficher (le code seulement si l'UE est inconnue). */
  nomUe(code: string): string {
    return this.ue(code)?.intitule ?? code;
  }

  option(sigle: string): Option | undefined {
    return this.optionsParSigle().get(sigle);
  }

  /** Nom complet d'une option SUP'COM (le sigle seulement si l'option est inconnue). */
  nomOption(sigle: string): string {
    return this.option(sigle)?.nom ?? sigle;
  }

  /** Collection correspondant à une ressource (utilisé par l'admin générique). */
  collection(ressource: Ressource): Collection<Row> {
    return this[ressource] as unknown as Collection<Row>;
  }

  /**
   * Crée (POST) ou remplace (PUT) un élément, puis met à jour la copie locale avec la version
   * renvoyée par l'API (champs calculés compris).
   */
  async save<T extends Row>(ressource: RessourceAdmin, item: T, creation: boolean): Promise<T> {
    const saved = creation
      ? await this.api.post<T>(`/admin/${ressource}`, item)
      : await this.api.put<T>(`/admin/${ressource}/${encodeURIComponent(item.id)}`, item);
    this.collection(ressource).upsert(saved);
    return saved;
  }

  /** Supprime un élément (l'API refuse avec un message clair s'il est encore utilisé ailleurs). */
  async remove(ressource: RessourceAdmin, id: string): Promise<void> {
    await this.api.delete(`/admin/${ressource}/${encodeURIComponent(id)}`);
    if (RECHARGER_APRES_SUPPRESSION.includes(ressource)) await this.load();
    else this.collection(ressource).remove(id);
  }

  /** Étapes de parcours d'un domaine ou d'une combinaison, dans l'ordre. */
  parcoursDe(cibleId: string): Parcours[] {
    return this.parcours
      .items()
      .filter((p) => p.cibleId === cibleId)
      .sort((a, b) => a.ordre - b.ordre);
  }

  combinaisonsDe(domaineId: string): Combinaison[] {
    return this.combinaisons.items().filter((c) => c.domaines.includes(domaineId));
  }

  sousDomainesDe(domaineId: string): SousDomaine[] {
    return this.sousDomaines
      .items()
      .filter((s) => s.domaineId === domaineId)
      .sort((a, b) => a.ordre - b.ordre);
  }

  /** Métiers dont la liste d'identifiants est donnée (ceux qui existent encore). */
  metiersParIds(ids: readonly string[]): Metier[] {
    return ids.flatMap((id) => {
      const m = this.metiers.get(id);
      return m ? [m] : [];
    });
  }

  ecolesDe(domaineId: string): Ecole[] {
    return this.ecoles.items().filter((e) => e.domaines.includes(domaineId));
  }

  programmesDe(ecoleId: string): Programme[] {
    return this.programmes.items().filter((p) => p.ecoleId === ecoleId);
  }

  /** Domaines dont la liste d'identifiants est donnée (ceux qui existent encore). */
  domainesParIds(ids: readonly string[]): Domaine[] {
    return ids.flatMap((id) => {
      const d = this.domaines.get(id);
      return d ? [d] : [];
    });
  }

  /** Lien vers la fiche d'un domaine ou d'une combinaison. */
  lienCible(id: string): string {
    if (this.domaines.get(id)) return `/domaines/domaine/${id}`;
    if (this.combinaisons.get(id)) return `/domaines/combo/${id}`;
    return '/domaines';
  }

  private async chargerTout(): Promise<void> {
    if (this.status() !== 'ready') this.status.set('loading');
    this.error.set('');
    try {
      const [listes, quiz, ues] = await Promise.all([
        Promise.all(INITIALES.map((r) => this.api.get<Row[]>(chemin(r)))),
        this.api.get<QuizAtlas>('/quiz'),
        this.api.get<Ue[]>('/ues'),
      ]);
      INITIALES.forEach((r, i) => this.collection(r).set(listes[i]));
      this.quizAtlas.set(quiz);
      this.ues.set(ues);
      this.status.set('ready');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Impossible de charger les contenus.');
      this.status.set('error');
    }
  }
}
