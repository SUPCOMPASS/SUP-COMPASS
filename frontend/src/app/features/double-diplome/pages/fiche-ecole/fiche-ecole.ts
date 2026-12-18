import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { DataService } from '@core/services/data.service';
import { AsyncState } from '@shared/components/async-state/async-state';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { InfoBulle } from '@shared/components/info-bulle/info-bulle';
import { PageHeader } from '@shared/components/page-header/page-header';
import { ProgrammeCarte } from '../../components/programme-carte/programme-carte';
import { EcoleVisuel } from '@shared/components/ecole-visuel/ecole-visuel';

/** Fiche d'une école partenaire : présentation, domaines préparés et une carte par programme. */
@Component({
  selector: 'app-fiche-ecole',
  imports: [RouterLink, PageHeader, EmptyState, AsyncState, InfoBulle, ProgrammeCarte, EcoleVisuel],
  templateUrl: './fiche-ecole.html',
  styleUrl: './fiche-ecole.css',
})
export class FicheEcole {
  protected readonly data = inject(DataService);
  private readonly title = inject(Title);

  readonly id = input.required<string>();

  protected readonly ecole = computed(() => this.data.ecoles.get(this.id()));
  /** Doubles diplômes d'abord, puis mobilités. */
  protected readonly programmes = computed(() =>
    [...this.data.programmesDe(this.id())].sort(
      (a, b) => Number(a.type !== 'DD') - Number(b.type !== 'DD'),
    ),
  );
  /** Domaines préparés par l'école (ceux qui existent encore). */
  protected readonly domaines = computed(() =>
    this.data.domainesParIds(this.ecole()?.domaines ?? []),
  );

  constructor() {
    effect(() => {
      if (this.data.status() !== 'ready') return;
      this.title.setTitle(`${this.ecole()?.nom ?? 'École introuvable'} | SUP'COMPASS`);
    });
  }
}
