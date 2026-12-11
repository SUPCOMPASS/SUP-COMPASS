import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Combinaison } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { ID_MANAGEMENT } from '../../../../core/utils/matching';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { NiveauBadge } from '../../../../shared/components/niveau-badge/niveau-badge';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { RosaceDomaines } from '../../../../shared/components/rosace-domaines/rosace-domaines';

/**
 * Carte des domaines : rosace des 11 domaines (tous égaux) et de leurs combinaisons.
 * Clic sur un domaine : ses combinaisons s'allument et le panneau le résume.
 * Clic sur une corde : la combinaison s'allume et le panneau la résume.
 * Le bouton « Voir la fiche » du panneau ouvre la page complète.
 */
@Component({
  selector: 'app-domaines',
  imports: [
    RouterLink,
    PageHeader,
    AsyncState,
    InfoBulle,
    NiveauBadge,
    RosaceDomaines,
    DomainePastille,
  ],
  templateUrl: './domaines.html',
  styleUrl: './domaines.css',
})
export class Domaines {
  protected readonly data = inject(DataService);

  protected readonly selectedId = signal<string | null>(null);
  /** Combinaison choisie (corde) ; exclusive avec le domaine choisi. */
  protected readonly comboId = signal<string | null>(null);

  protected readonly selection = computed(() => {
    const id = this.selectedId();
    return id ? (this.data.domaines.get(id) ?? null) : null;
  });

  /** Combinaisons du domaine choisi (techniques d'abord, Management à la fin). */
  protected readonly combinaisonsSelection = computed(() => {
    const id = this.selectedId();
    if (!id) return [];
    const management = (c: Combinaison) => Number(c.domaines.includes(ID_MANAGEMENT));
    return this.data.combinaisons
      .items()
      .filter((c) => c.domaines.includes(id))
      .sort((x, y) => management(x) - management(y));
  });

  protected readonly combinaison = computed(() => {
    const id = this.comboId();
    return id ? (this.data.combinaisons.items().find((c) => c.id === id) ?? null) : null;
  });

  /** Domaines de la combinaison choisie (nom complet). */
  protected readonly domainesCombinaison = computed(() =>
    (this.combinaison()?.domaines ?? []).flatMap((id) => {
      const d = this.data.domaines.get(id);
      return d ? [d] : [];
    }),
  );

  protected choisirCombinaison(c: Combinaison): void {
    this.selectedId.set(null);
    this.comboId.set(c.id);
  }

  protected choisirDomaine(id: string): void {
    this.comboId.set(null);
    this.selectedId.set(id);
  }
}
