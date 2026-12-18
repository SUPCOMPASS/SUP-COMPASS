import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Programme } from '../../../../core/models/models';
import { DataService } from '../../../../core/services/data.service';
import { LIBELLE_TYPE, moyennesMin, texte } from '../../../../core/utils/programmes';
import { EcoleVisuel } from '../../../../shared/components/ecole-visuel/ecole-visuel';

/** Carte d'un programme : école, type, intitulé et 3 pastilles (places, moyenne min., appel). */
@Component({
  selector: 'app-programme-carte',
  imports: [RouterLink, EcoleVisuel],
  templateUrl: './programme-carte.html',
  styleUrl: './programme-carte.css',
  host: { '[class.grise]': 'grise()' },
})
export class ProgrammeCarte {
  private readonly data = inject(DataService);
  readonly programme = input.required<Programme>();
  /** Seuil INDP1 au-dessus de la moyenne saisie : la carte reste visible, grisée. */
  readonly grise = input(false);
  /** Sur la fiche de l'école, la photo et le nom de l'école sont déjà affichés. */
  readonly avecEcole = input(true);

  protected readonly ecole = computed(() => this.data.ecoles.get(this.programme().ecoleId));
  protected readonly libelleType = computed(() => LIBELLE_TYPE[this.programme().type]);
  protected readonly places = computed(() => texte(this.programme().places));
  protected readonly moyennes = computed(() => moyennesMin(this.programme()));
  protected readonly appel = computed(() => texte(this.programme().periodeAppel));
}
