import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Programme } from '@core/models/models';
import { DataService } from '@core/services/data.service';
import { LIBELLE_TYPE, MesMoyennes, placerSurFrise, sousUnSeuil } from '@core/utils/programmes';

/** Abréviations usuelles (juin et juillet restent distincts). */
const ABREGES: Record<string, string> = {
  Septembre: 'Sept',
  Octobre: 'Oct',
  Novembre: 'Nov',
  Décembre: 'Déc',
  Janvier: 'Janv',
  Février: 'Févr',
  Mars: 'Mars',
  Avril: 'Avr',
  Mai: 'Mai',
  Juin: 'Juin',
  Juillet: 'Juil',
  Août: 'Août',
};

/**
 * Frise « Quand candidater ? » : de septembre à août, un point par programme sur le mois
 * habituel de lancement de son appel. Les programmes sans mois sont regroupés à la fin.
 */
@Component({
  selector: 'app-frise-appels',
  imports: [RouterLink],
  templateUrl: './frise-appels.html',
  styleUrl: './frise-appels.css',
})
export class FriseAppels {
  private readonly data = inject(DataService);
  readonly programmes = input.required<readonly Programme[]>();
  /** Moyennes saisies : les programmes dont un seuil n'est pas atteint sont grisés. */
  readonly mesMoyennes = input<MesMoyennes>({ indp1: null, s3: null });

  protected readonly frise = computed(() => placerSurFrise(this.programmes()));

  protected abrege(mois: string): string {
    return ABREGES[mois] ?? mois;
  }

  protected grise(p: Programme): boolean {
    return sousUnSeuil(p, this.mesMoyennes());
  }

  /** Nom accessible d'un point : école, programme, type et mois. */
  protected libelle(p: Programme): string {
    const ecole = this.data.ecoles.get(p.ecoleId)?.nom ?? p.ecoleId;
    const mois = p.moisLancementAppel
      ? `appel en ${p.moisLancementAppel.toLowerCase()}`
      : 'date inconnue';
    return `${ecole} : ${p.intitule} (${LIBELLE_TYPE[p.type]}, ${mois})`;
  }

  protected ecole(p: Programme): string {
    return this.data.ecoles.get(p.ecoleId)?.nom ?? p.ecoleId;
  }
}
