import { Component, computed, inject, input } from '@angular/core';
import { Demande, RegionId } from '../../../core/models/models';
import { DataService } from '../../../core/services/data.service';
import { InfoBulle } from '../info-bulle/info-bulle';
import { NiveauBadge } from '../niveau-badge/niveau-badge';

const ORDRE: RegionId[] = ['tn', 'eu', 'na', 'gcc'];

/** Mini-grille de la demande par région : aujourd'hui et en 2030 (niveaux seulement). */
@Component({
  selector: 'app-demande-grille',
  imports: [NiveauBadge, InfoBulle],
  templateUrl: './demande-grille.html',
  styleUrl: './demande-grille.css',
})
export class DemandeGrille {
  private readonly data = inject(DataService);
  readonly demande = input.required<Demande>();

  protected readonly regions = computed(() =>
    ORDRE.map((id) => ({ id, nom: this.data.regions.get(id)?.nom ?? id.toUpperCase() })),
  );
}
