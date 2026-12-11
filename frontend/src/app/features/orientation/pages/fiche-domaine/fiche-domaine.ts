import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { DataService } from '../../../../core/services/data.service';
import { ProfileService } from '../../../../core/services/profile.service';
import { trierParAvenir } from '../../../../core/utils/niveaux';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { DemandeGrille } from '../../../../shared/components/demande-grille/demande-grille';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { MetierCard } from '../../../../shared/components/metier-card/metier-card';
import { NiveauBadge } from '../../../../shared/components/niveau-badge/niveau-badge';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { Roadmap } from '../../../../shared/components/roadmap/roadmap';
import { UeNom } from '../../../../shared/components/ue-nom/ue-nom';
import { FormationsLiees } from '../../components/formations-liees/formations-liees';

/**
 * Fiche domaine : visible sans défiler (nom, phrase, 3 badges, demande par région, métiers),
 * le détail est replié (présentation, sous-domaines, combinaisons, UE, options, écoles, parcours).
 */
@Component({
  selector: 'app-fiche-domaine',
  imports: [
    DomainePastille,
    RouterLink,
    PageHeader,
    Roadmap,
    EmptyState,
    AsyncState,
    InfoBulle,
    NiveauBadge,
    DemandeGrille,
    MetierCard,
    UeNom,
    FormationsLiees,
  ],
  templateUrl: './fiche-domaine.html',
  styleUrl: './fiche-domaine.css',
})
export class FicheDomaine {
  protected readonly data = inject(DataService);
  private readonly title = inject(Title);
  protected readonly auth = inject(AuthService);
  protected readonly profile = inject(ProfileService);

  /** Paramètre d'URL `:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly domaine = computed(() => this.data.domaines.get(this.id()));
  protected readonly parcours = computed(() => this.data.parcoursDe(this.id()));
  protected readonly metiers = computed(() =>
    trierParAvenir(this.data.metiersParIds(this.domaine()?.metiers ?? [])),
  );
  protected readonly sousDomaines = computed(() => this.data.sousDomainesDe(this.id()));
  protected readonly combinaisons = computed(() => this.data.combinaisonsDe(this.id()));
  protected readonly estFavori = computed(() => this.profile.favoris().includes(this.id()));
  protected readonly favoriErreur = signal('');

  constructor() {
    effect(() => {
      if (this.data.status() !== 'ready') return;
      this.title.setTitle(`${this.domaine()?.nom ?? 'Domaine introuvable'} | SUP'COMPASS`);
    });
  }

  protected async toggleFavori(): Promise<void> {
    this.favoriErreur.set('');
    try {
      await this.profile.toggleFavori(this.id());
    } catch (e) {
      this.favoriErreur.set(
        e instanceof Error ? e.message : 'Impossible de mettre à jour tes favoris.',
      );
    }
  }
}
