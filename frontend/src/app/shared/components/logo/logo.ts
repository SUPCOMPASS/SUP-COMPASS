import { Component, booleanAttribute, input } from '@angular/core';

/** Branches de la rose des vents (viewBox 0 0 64 64) : 4 diagonales, 3 cardinales, le nord. */
export const ROSE = {
  diagonales: [
    '44.02,19.98 37.94,32 32,32 32,26.06',
    '44.02,44.02 32,37.94 32,32 37.94,32',
    '19.98,44.02 26.06,32 32,32 32,37.94',
    '19.98,19.98 32,26.06 32,32 26.06,32',
  ],
  cardinales: [
    '61,32 39.5,39.5 32,32 39.5,24.5',
    '32,61 24.5,39.5 32,32 39.5,39.5',
    '3,32 24.5,24.5 32,32 24.5,39.5',
  ],
  nord: '32,3 39.5,24.5 32,32 24.5,24.5',
};

/**
 * Logo SUP'COMPASS : rose des vents (le nord en orange marque le cap) et nom.
 * `fond="sombre"` pour un fond bleu nuit (pied de page).
 */
@Component({
  selector: 'app-logo',
  templateUrl: './logo.html',
  styleUrl: './logo.css',
  host: { '[class]': 'fond()' },
})
export class Logo {
  readonly fond = input<'clair' | 'sombre'>('clair');
  /** Taille de l'icône, en px. */
  readonly taille = input(30);
  /** Icône seule, sans le nom. */
  readonly iconeSeule = input(false, { transform: booleanAttribute });

  protected readonly rose = ROSE;
}
