import { Component, computed, inject, input } from '@angular/core';
import { DataService } from '../../../core/services/data.service';
import { InfoBulle } from '../info-bulle/info-bulle';

/** Nom d'une UE ; le code et le semestre vont en infobulle. */
@Component({
  selector: 'app-ue-nom',
  imports: [InfoBulle],
  template: `<app-info-bulle terme="ue" [texte]="detail()">{{ nom() }}</app-info-bulle>`,
})
export class UeNom {
  private readonly data = inject(DataService);
  readonly code = input.required<string>();

  protected readonly nom = computed(() => this.data.nomUe(this.code()));
  protected readonly detail = computed(() => {
    const ue = this.data.ue(this.code());
    return ue
      ? `Unité d'enseignement ${ue.code}, semestre ${ue.semestre.slice(1)} (${ue.annee}).`
      : '';
  });
}
