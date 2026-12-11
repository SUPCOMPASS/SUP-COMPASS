import { Component, input } from '@angular/core';
import { DomainePastille } from '../domaine-pastille/domaine-pastille';
import { RouterLink } from '@angular/router';

/** Carte de présentation d'un domaine (accueil, favoris du profil) avec sa pastille. */
@Component({
  selector: 'app-domain-card',
  imports: [DomainePastille, RouterLink],
  templateUrl: './domain-card.html',
  styleUrl: './domain-card.css',
})
export class DomainCard {
  /** Identifiant du domaine (icône et couleur). */
  readonly domaine = input.required<string>();
  readonly nom = input.required<string>();
  readonly resume = input.required<string>();
  readonly tags = input<string[]>([]);
  readonly link = input.required<string>();
}
