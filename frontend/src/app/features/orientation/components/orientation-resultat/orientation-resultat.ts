import { Component, booleanAttribute, computed, input } from '@angular/core';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { RouterLink } from '@angular/router';
import { Orientation, lienOrientation, nomOrientation } from '../../../../core/utils/matching';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';

/** Résultat de l'Atlas : domaine, combinaison ou « + Management », avec le lien direct vers la fiche. */
@Component({
  selector: 'app-orientation-resultat',
  imports: [DomainePastille, RouterLink, InfoBulle],
  templateUrl: './orientation-resultat.html',
  styleUrl: './orientation-resultat.css',
})
export class OrientationResultat {
  readonly orientation = input.required<Orientation>();
  /** Réponses très prudentes, accentuées par le calcul : une note le signale. */
  readonly prudent = input(false, { transform: booleanAttribute });

  protected readonly nom = computed(() => nomOrientation(this.orientation()));
  protected readonly lien = computed(() => lienOrientation(this.orientation()));
  /** Domaines du résultat (pastilles). */
  protected readonly domainesIds = computed(() => {
    const o = this.orientation();
    if (o.type === 'domaine') return [o.domaine.id];
    if (o.type === 'combinaison') return o.combinaison.domaines;
    if (o.type === 'management') return [o.domaine.id, 'mi'];
    return [];
  });
  protected readonly resume = computed(() => {
    const o = this.orientation();
    if (o.type === 'domaine') return o.domaine.resume;
    if (o.type === 'combinaison') return o.combinaison.resume;
    if (o.type === 'management') return o.combinaison?.resume ?? o.domaine.resume;
    return '';
  });
}
