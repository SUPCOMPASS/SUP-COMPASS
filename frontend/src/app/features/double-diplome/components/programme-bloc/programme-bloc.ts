import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Programme } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';

/**
 * Un programme (double diplôme ou mobilité) : l'essentiel visible, le reste replié.
 * Rien n'est inventé : un champ vide affiche « — » et les champs « à compléter » sont signalés.
 */
@Component({
  selector: 'app-programme-bloc',
  imports: [RouterLink, InfoBulle],
  templateUrl: './programme-bloc.html',
  styleUrl: './programme-bloc.css',
})
export class ProgrammeBloc {
  private readonly data = inject(DataService);
  readonly programme = input.required<Programme>();
  /** Date limite connue de l'école. */
  readonly deadline = input<string | null>(null);

  protected readonly estDD = computed(() => this.programme().type === 'DD');

  /** Domaines préparés par le programme (union de ses filières, ou ses domaines). */
  protected readonly domaines = computed(() => this.data.domainesParIds(this.programme().domaines));

  protected nomDomaine(id: string): string {
    return this.data.domaines.get(id)?.nom ?? id;
  }

  protected valeur(v: string | number | null | undefined): string {
    return v === null || v === undefined || v === '' ? '—' : String(v);
  }

  /** Date ISO (2026-09-07) affichée en français (07/09/2026) ; texte libre inchangé. */
  protected date(d: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : d;
  }
}
