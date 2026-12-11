import { Component, computed, effect, inject, input } from '@angular/core';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../../core/services/data.service';
import { lireFiliere } from '../../../../core/utils/filieres';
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
import {
  DoubleDiplomeRef,
  FormationsLiees,
} from '../../components/formations-liees/formations-liees';

/** Même structure que la fiche domaine, pour une combinaison de deux domaines (ex. IA + Cyber). */
@Component({
  selector: 'app-fiche-combinaison',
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
  templateUrl: './fiche-combinaison.html',
  styleUrls: ['../fiche-domaine/fiche-domaine.css', './fiche-combinaison.css'],
})
export class FicheCombinaison {
  protected readonly data = inject(DataService);
  private readonly title = inject(Title);

  readonly id = input.required<string>();

  protected readonly combinaison = computed(() => this.data.combinaisons.get(this.id()));
  protected readonly parcours = computed(() => this.data.parcoursDe(this.id()));
  /** Domaines qui composent la combinaison (ceux qui existent encore). */
  protected readonly domaines = computed(() =>
    this.data.domainesParIds(this.combinaison()?.domaines ?? []),
  );
  protected readonly metiers = computed(() =>
    trierParAvenir(this.data.metiersParIds(this.combinaison()?.metiers ?? [])),
  );

  /** Doubles diplômes de la combinaison, avec les filières qui la préparent. */
  protected readonly doublesDiplomes = computed<DoubleDiplomeRef[]>(() => {
    const c = this.combinaison();
    if (!c) return [];
    const filieres = c.filieres.map(lireFiliere);
    return c.doublesDiplomes.map((programmeId) => ({
      programmeId,
      filieres: filieres.filter((f) => f.programmeId === programmeId).map((f) => f.code),
    }));
  });

  constructor() {
    effect(() => {
      if (this.data.status() !== 'ready') return;
      this.title.setTitle(`${this.combinaison()?.nom ?? 'Combinaison introuvable'} | SUP'COMPASS`);
    });
  }
}
