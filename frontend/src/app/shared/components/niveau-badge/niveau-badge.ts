import { Component, computed, inject, input } from '@angular/core';
import { Niveau } from '../../../core/models/models';
import { GlossaireService } from '../../../core/services/glossaire.service';
import { InfoBulle } from '../info-bulle/info-bulle';

/** Indicateurs affichés en badge (identifiant = terme du glossaire). */
export type Indicateur =
  'avenir' | 'risque' | 'exposition' | 'debutants' | 'demande' | 'demande2030';
export type CouleurNiveau = 'vert' | 'orange' | 'gris' | 'rouge';

export const LIBELLE_INDICATEUR: Record<Indicateur, string> = {
  avenir: 'Avenir',
  risque: 'Risque IA',
  exposition: 'Exposition IA',
  debutants: 'Débutants',
  demande: 'Demande',
  demande2030: 'Demande 2030',
};

/**
 * Couleur d'un niveau (table couleur_niveau) : pour l'avenir, la demande et l'ouverture aux débutants,
 * « fort » est bon (vert) ;
 * pour l'exposition et le risque, « fort » est mauvais (rouge).
 */
export function couleurNiveau(indicateur: Indicateur, niveau: Niveau): CouleurNiveau {
  const negatif = indicateur === 'risque' || indicateur === 'exposition';
  if (niveau === 'moyen') return 'orange';
  if (niveau === 'fort') return negatif ? 'rouge' : 'vert';
  return negatif ? 'vert' : 'gris';
}

/** Badge de niveau (fort / moyen / faible, jamais de chiffre) avec le sens du niveau en infobulle. */
@Component({
  selector: 'app-niveau-badge',
  imports: [InfoBulle],
  template: `<app-info-bulle [terme]="indicateur()" [texte]="infobulle()"
    ><span class="nb" [class]="'nb nb-' + couleur()"
      ><span class="nb-point" aria-hidden="true"></span>
      @if (!seul()) {
        <span class="nb-label">{{ libelle() ?? libelles[indicateur()] }}</span>
      }
      <span class="nb-niveau">{{ niveau() }}</span></span
    ></app-info-bulle
  >`,
  styleUrl: './niveau-badge.css',
})
export class NiveauBadge {
  private readonly glossaire = inject(GlossaireService);

  readonly indicateur = input.required<Indicateur>();
  readonly niveau = input.required<Niveau>();
  /** Libellé à la place de celui de l'indicateur (ex. « Tunisie »). */
  readonly libelle = input<string>();
  /** N'afficher que le niveau (grilles). */
  readonly seul = input(false);

  protected readonly libelles = LIBELLE_INDICATEUR;
  protected readonly couleur = computed(() => couleurNiveau(this.indicateur(), this.niveau()));
  protected readonly infobulle = computed(() => {
    const nom = this.libelle()
      ? `${LIBELLE_INDICATEUR[this.indicateur()]} (${this.libelle()})`
      : LIBELLE_INDICATEUR[this.indicateur()];
    const sens =
      this.glossaire.sensNiveau(this.indicateur(), this.niveau()) ||
      this.glossaire.court(this.indicateur());
    return `${nom} ${this.niveau()} : ${sens}`;
  });
}
