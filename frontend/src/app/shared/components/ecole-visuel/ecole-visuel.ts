import { Component, computed, input } from '@angular/core';
import { Ecole } from '../../../core/models/models';

/**
 * Photo d'une école (bandeau de la fiche ou vignette de la carte), avec son crédit.
 * Sans photo : visuel neutre aux couleurs du site, avec les initiales de l'école.
 */
@Component({
  selector: 'app-ecole-visuel',
  templateUrl: './ecole-visuel.html',
  styleUrl: './ecole-visuel.css',
  host: { '[class]': 'format()' },
})
export class EcoleVisuel {
  readonly ecole = input.required<Pick<Ecole, 'nom' | 'photo' | 'photoCredit'>>();
  readonly format = input<'bandeau' | 'vignette'>('vignette');

  /** Chemin du site (assets/…) rendu absolu ; une URL http(s) est gardée telle quelle. */
  protected readonly src = computed(() => {
    const p = this.ecole().photo;
    if (!p) return null;
    return /^https?:\/\//.test(p) || p.startsWith('/') ? p : `/${p}`;
  });

  protected readonly initiales = computed(() =>
    this.ecole()
      .nom.split(/[\s\-–’']+/)
      .filter((m) => m.length > 2 || /^[A-Z]{2,}$/.test(m))
      .slice(0, 2)
      .map((m) => m[0].toUpperCase())
      .join(''),
  );
}
