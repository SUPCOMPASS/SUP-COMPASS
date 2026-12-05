import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Combinaison, Domaine } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { ID_MANAGEMENT } from '../../../../core/utils/matching';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { NiveauBadge } from '../../../../shared/components/niveau-badge/niveau-badge';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { BLOC, Point, VUE, chemin, position } from './carte';

type Bloc = { domaine: Domaine; centre: Point };
type Lien = { combinaison: Combinaison; a: string; b: string; d: string; passerelle: boolean };

/**
 * Carte des domaines : les 11 domaines en blocs, une flèche par combinaison,
 * Management au centre (liens fins en pointillé). Aucun métier sur la carte.
 * 1er clic sur un domaine : ses combinaisons s'allument ; 2e clic : sa fiche.
 */
@Component({
  selector: 'app-domaines',
  imports: [RouterLink, PageHeader, AsyncState, InfoBulle, NiveauBadge],
  templateUrl: './domaines.html',
  styleUrl: './domaines.css',
})
export class Domaines {
  protected readonly data = inject(DataService);
  private readonly router = inject(Router);

  protected readonly vue = VUE;
  protected readonly bloc = BLOC;
  protected readonly selectedId = signal<string | null>(null);

  protected readonly blocs = computed<Bloc[]>(() =>
    this.data.domaines.items().map((domaine, i) => ({ domaine, centre: position(domaine.id, i) })),
  );

  private readonly centres = computed(
    () => new Map(this.blocs().map((b) => [b.domaine.id, b.centre])),
  );

  protected readonly liens = computed<Lien[]>(() => {
    const centres = this.centres();
    return this.data.combinaisons.items().flatMap((combinaison) => {
      const [a, b] = combinaison.domaines;
      const pa = a ? centres.get(a) : undefined;
      const pb = b ? centres.get(b) : undefined;
      if (!a || !b || !pa || !pb) return [];
      const obstacles = [...centres.entries()]
        .filter(([id]) => id !== a && id !== b)
        .map(([, p]) => p);
      const passerelle = a === ID_MANAGEMENT || b === ID_MANAGEMENT;
      return [{ combinaison, a, b, d: chemin(pa, pb, obstacles).d, passerelle }];
    });
  });

  protected readonly selection = computed(() => {
    const id = this.selectedId();
    return id ? (this.data.domaines.get(id) ?? null) : null;
  });

  /** Combinaisons du domaine choisi (techniques d'abord, la passerelle Management à la fin). */
  protected readonly combinaisonsSelection = computed(() => {
    const id = this.selectedId();
    if (!id) return [];
    return this.liens()
      .filter((l) => l.a === id || l.b === id)
      .sort((x, y) => Number(x.passerelle) - Number(y.passerelle))
      .map((l) => l.combinaison);
  });

  /** Domaines reliés au domaine choisi. */
  private readonly voisins = computed(() => {
    const id = this.selectedId();
    const set = new Set<string>();
    if (!id) return set;
    set.add(id);
    for (const l of this.liens()) if (l.a === id || l.b === id) set.add(l.a).add(l.b);
    return set;
  });

  protected choisir(id: string): void {
    if (this.selectedId() === id) {
      void this.router.navigate(['/domaines/domaine', id]);
    } else {
      this.selectedId.set(id);
    }
  }

  protected lienActif(l: Lien): boolean {
    const id = this.selectedId();
    return !!id && (l.a === id || l.b === id);
  }

  protected estAttenue(id: string): boolean {
    return !!this.selectedId() && !this.voisins().has(id);
  }

  /** Coupe un nom trop long en deux lignes pour tenir dans le bloc. */
  protected lignes(nom: string): string[] {
    if (nom.length <= 18) return [nom];
    const mots = nom.split(' ');
    let premiere = '';
    while (mots.length && (premiere + ' ' + mots[0]).trim().length <= 18) {
      premiere = (premiere + ' ' + mots.shift()).trim();
    }
    return [premiere, mots.join(' ')].filter(Boolean);
  }
}
