import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../../../../core/services/data.service';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { Ecole, TypeProgramme } from '../../../../core/models/models';
import { LIBELLE_TYPE, SchoolCard } from '../../../../shared/components/school-card/school-card';

const TOUS = 'all';

export type FiltresEcoles = { pays: string; type: string; domaine: string; rang: number };

/**
 * Filtre les écoles. Un rang non renseigné (null) ne masque jamais l'école :
 * seules les bornes connues sont comparées au rang de l'étudiant.
 */
export function filtrerEcoles(ecoles: readonly Ecole[], f: FiltresEcoles): Ecole[] {
  return ecoles.filter((ecole) => {
    const matchPays = f.pays === TOUS || ecole.pays === f.pays;
    const matchType = f.type === TOUS || ecole.types.includes(f.type as TypeProgramme);
    const matchDom = f.domaine === TOUS || ecole.domaines.includes(f.domaine);
    const matchRang =
      isNaN(f.rang) ||
      ((ecole.rangMin === null || f.rang >= ecole.rangMin) &&
        (ecole.rangMax === null || f.rang <= ecole.rangMax));
    return matchPays && matchType && matchDom && matchRang;
  });
}

@Component({
  selector: 'app-ecoles',
  imports: [PageHeader, SchoolCard, EmptyState, AsyncState],
  templateUrl: './ecoles.html',
  styleUrl: './ecoles.css',
})
export class Ecoles {
  protected readonly data = inject(DataService);

  protected readonly tous = TOUS;

  /** Options de filtre déduites des données (elles suivent les ajouts faits dans l'admin). */
  protected readonly paysList = computed(() =>
    [...new Set(this.data.ecoles.items().map((e) => e.pays))].sort(),
  );
  protected readonly types = (Object.keys(LIBELLE_TYPE) as TypeProgramme[]).map((id) => ({
    id,
    label: LIBELLE_TYPE[id],
  }));
  protected readonly domainesFilter = this.data.domaines.items;

  protected readonly selectedPays = signal<string>(TOUS);
  protected readonly selectedType = signal<string>(TOUS);
  protected readonly selectedDomaine = signal<string>(TOUS);
  protected readonly rangInput = signal('');

  protected readonly filteredEcoles = computed(() =>
    filtrerEcoles(this.data.ecoles.items(), {
      pays: this.selectedPays(),
      type: this.selectedType(),
      domaine: this.selectedDomaine(),
      rang: parseInt(this.rangInput(), 10),
    }),
  );

  protected onRangChange(event: Event): void {
    this.rangInput.set((event.target as HTMLInputElement).value);
  }

  protected reset(): void {
    this.selectedPays.set(TOUS);
    this.selectedType.set(TOUS);
    this.selectedDomaine.set(TOUS);
    this.rangInput.set('');
  }
}
