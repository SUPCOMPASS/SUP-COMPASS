import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../../core/services/data.service';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { DemandeGrille } from '../../../../shared/components/demande-grille/demande-grille';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { NiveauBadge } from '../../../../shared/components/niveau-badge/niveau-badge';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { UeNom } from '../../../../shared/components/ue-nom/ue-nom';
import { ACCES } from '../metiers/metiers';

/** Fiche métier : badges, demande par région, puis le détail replié (missions, UE, options…). */
@Component({
  selector: 'app-fiche-metier',
  imports: [
    RouterLink,
    PageHeader,
    AsyncState,
    EmptyState,
    InfoBulle,
    NiveauBadge,
    DemandeGrille,
    UeNom,
  ],
  templateUrl: './fiche-metier.html',
  styleUrl: './fiche-metier.css',
})
export class FicheMetier {
  protected readonly data = inject(DataService);
  private readonly title = inject(Title);

  readonly id = input.required<string>();

  protected readonly metier = computed(() => this.data.metiers.get(this.id()));
  protected readonly domaines = computed(() =>
    this.data.domainesParIds(this.metier()?.domaines ?? []),
  );
  protected readonly sousDomaine = computed(() => {
    const m = this.metier();
    return m ? this.data.sousDomaines.get(m.sousDomaine) : undefined;
  });
  protected readonly secteurs = computed(() =>
    (this.metier()?.secteurs ?? []).map((s) => this.data.secteurs.get(s)?.nom ?? s),
  );
  protected readonly acces = computed(
    () => ACCES.find((a) => a.id === this.metier()?.acces)?.label ?? '',
  );

  constructor() {
    effect(() => {
      if (this.data.status() !== 'ready') return;
      this.title.setTitle(`${this.metier()?.nom ?? 'Métier introuvable'} | SUP'COMPASS`);
    });
  }
}
