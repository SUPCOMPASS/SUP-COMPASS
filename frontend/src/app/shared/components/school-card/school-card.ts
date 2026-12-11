import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EcoleVisuel } from '../ecole-visuel/ecole-visuel';
import { Ecole, TypeProgramme } from '../../../core/models/models';

/** Libellé court d'un type de programme. */
export const LIBELLE_TYPE: Record<TypeProgramme, string> = {
  DD: 'Double diplôme',
  MND: 'Mobilité',
};

/** Carte d'une école partenaire (liste double diplôme, fiche domaine). */
@Component({
  selector: 'app-school-card',
  imports: [RouterLink, EcoleVisuel],
  templateUrl: './school-card.html',
  styleUrl: './school-card.css',
})
export class SchoolCard {
  readonly ecole = input.required<Ecole>();

  protected libelleType(type: TypeProgramme): string {
    return LIBELLE_TYPE[type] ?? type;
  }
}
