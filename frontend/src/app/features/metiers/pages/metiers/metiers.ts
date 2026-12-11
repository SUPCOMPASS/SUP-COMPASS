import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { Acces, Metier, Niveau, Source } from '../../../../core/models/models';
import { ApiService } from '../../../../core/services/api.service';
import { DataService } from '../../../../core/services/data.service';
import { RANG_NIVEAU, trierParAvenir } from '../../../../core/utils/niveaux';
import { estNouveau } from '../../../../core/utils/nouveaux';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { MetierCard } from '../../../../shared/components/metier-card/metier-card';
import { PageHeader } from '../../../../shared/components/page-header/page-header';

type Tri =
  | 'domaine'
  | 'avenir'
  | 'debutants'
  | 'risque'
  | 'exposition'
  | 'tn'
  | 'tn2030'
  | 'eu'
  | 'gcc'
  | 'nom';

export const TRIS: { id: Tri; label: string }[] = [
  { id: 'domaine', label: 'Par domaine et sous-domaine' },
  { id: 'avenir', label: 'Meilleur avenir d’abord' },
  { id: 'debutants', label: 'Plus ouverts aux débutants' },
  { id: 'risque', label: 'Plus faible risque IA d’abord' },
  { id: 'exposition', label: 'Moins exposés à l’IA d’abord' },
  { id: 'tn', label: 'Plus demandés en Tunisie' },
  { id: 'tn2030', label: 'Plus demandés en Tunisie en 2030' },
  { id: 'eu', label: 'Plus demandés en Europe' },
  { id: 'gcc', label: 'Plus demandés dans le Golfe' },
  { id: 'nom', label: 'Ordre alphabétique' },
];

export const ACCES: { id: Acces; label: string }[] = [
  { id: 'junior', label: 'Dès la sortie de l’école' },
  { id: 'expérimenté', label: 'Après quelques années' },
  { id: 'doctorat', label: 'Avec un doctorat' },
];

/** Filtre « Ouverts aux débutants ». */
export const DEBUTANTS: { id: Niveau; label: string }[] = [
  { id: 'fort', label: 'Très ouverts' },
  { id: 'moyen', label: 'Assez ouverts' },
  { id: 'faible', label: 'Peu ouverts' },
];

/** Sources des niveaux (marché de l'emploi et IA), sans les documents de l'école et des partenaires. */
export const estSourceDesNiveaux = (id: string) => {
  const n = Number(id.slice(1));
  return (n >= 16 && n <= 32) || (n >= 41 && n <= 53);
};

const desc = (n: Niveau) => -RANG_NIVEAU[n];
const asc = (n: Niveau) => RANG_NIVEAU[n];

/** Clé de tri d'un métier (plus petit = premier). */
const CLES: Record<Exclude<Tri, 'domaine' | 'nom'>, (m: Metier) => number> = {
  avenir: (m) => desc(m.niveaux.avenir),
  debutants: (m) => desc(m.niveaux.debutants),
  risque: (m) => asc(m.niveaux.risque),
  exposition: (m) => asc(m.niveaux.exposition),
  tn: (m) => desc(m.niveaux.demande.actuelle.tn),
  tn2030: (m) => desc(m.niveaux.demande['2030'].tn),
  eu: (m) => desc(m.niveaux.demande.actuelle.eu),
  gcc: (m) => desc(m.niveaux.demande.actuelle.gcc),
};

/** Trie les métiers ; à niveau égal, par avenir puis par nom. */
export function trierMetiers(metiers: readonly Metier[], tri: Tri): Metier[] {
  if (tri === 'nom') return [...metiers].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  if (tri === 'domaine' || tri === 'avenir') return trierParAvenir(metiers);
  const cle = CLES[tri];
  const base = trierParAvenir(metiers);
  return base.sort((a, b) => cle(a) - cle(b));
}

/**
 * Explorateur des métiers (vue secondaire, sous la Carte des domaines) :
 * domaines → sous-domaines → métiers, avec badges, filtres et tri par niveau.
 */
@Component({
  selector: 'app-metiers',
  imports: [DomainePastille, PageHeader, AsyncState, EmptyState, MetierCard, InfoBulle],
  templateUrl: './metiers.html',
  styleUrl: './metiers.css',
})
export class Metiers {
  protected readonly data = inject(DataService);
  private readonly api = inject(ApiService);

  /** ?domaine=ia (lien depuis une fiche). */
  readonly domaine = input<string>();

  protected readonly tris = TRIS;
  protected readonly accesListe = ACCES;
  protected readonly debutantsListe = DEBUTANTS;
  protected readonly estNouveau = estNouveau;
  protected readonly filtreDomaine = linkedSignal(() => this.domaine() ?? '');
  protected readonly filtreAcces = signal('');
  protected readonly filtreSecteur = signal('');
  protected readonly filtreDebutants = signal('');
  protected readonly recherche = signal('');
  protected readonly tri = signal<Tri>('domaine');

  protected readonly filtres = computed(() => {
    const domaine = this.filtreDomaine();
    const acces = this.filtreAcces();
    const secteur = this.filtreSecteur();
    const debutants = this.filtreDebutants();
    const texte = this.recherche().trim().toLowerCase();
    return this.data.metiers
      .items()
      .filter(
        (m) =>
          (!domaine || m.domaines.includes(domaine)) &&
          (!acces || m.acces === acces) &&
          (!secteur || m.secteurs.includes(secteur)) &&
          (!debutants || m.niveaux.debutants === debutants) &&
          (!texte || `${m.nom} ${m.resume}`.toLowerCase().includes(texte)),
      );
  });

  protected readonly tries = computed(() => trierMetiers(this.filtres(), this.tri()));

  /** Vue groupée : domaine (principal) → sous-domaine → métiers. */
  protected readonly groupes = computed(() => {
    const metiers = this.filtres();
    return this.data.domaines.items().flatMap((d) => {
      const sous = this.data.sousDomainesDe(d.id).flatMap((s) => {
        const liste = trierParAvenir(metiers.filter((m) => m.sousDomaine === s.id));
        return liste.length ? [{ sousDomaine: s, metiers: liste }] : [];
      });
      return sous.length ? [{ domaine: d, sous }] : [];
    });
  });

  /** Sources de la section « D'où viennent ces niveaux ? », chargées à la première ouverture. */
  protected readonly sources = signal<Source[] | null>(null);
  protected readonly sourcesErreur = signal(false);

  protected chargerSources(event: Event): void {
    if (!(event.target as HTMLDetailsElement).open || this.sources()) return;
    this.sourcesErreur.set(false);
    this.api.get<Source[]>('/sources').then(
      (s) => this.sources.set(s.filter((x) => x.url && estSourceDesNiveaux(x.id))),
      () => this.sourcesErreur.set(true),
    );
  }

  protected valeur(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected changerTri(event: Event): void {
    this.tri.set(this.valeur(event) as Tri);
  }

  protected reinitialiser(): void {
    this.filtreDomaine.set('');
    this.filtreAcces.set('');
    this.filtreSecteur.set('');
    this.filtreDebutants.set('');
    this.recherche.set('');
    this.tri.set('domaine');
  }
}
