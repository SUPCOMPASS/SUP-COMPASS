import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Metier } from '../../../core/models/models';
import { NiveauBadge } from '../niveau-badge/niveau-badge';

/** Carte d'un métier : nom, phrase de résumé et 4 badges de niveau (avenir, risque, exposition, demande). */
@Component({
  selector: 'app-metier-card',
  imports: [RouterLink, NiveauBadge],
  templateUrl: './metier-card.html',
  styleUrl: './metier-card.css',
})
export class MetierCard {
  readonly metier = input.required<Metier>();
  /** Affiche la phrase de résumé (masquée dans les listes compactes). */
  readonly resume = input(true);
}
