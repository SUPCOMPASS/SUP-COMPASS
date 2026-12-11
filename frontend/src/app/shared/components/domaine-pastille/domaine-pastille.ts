import { Component, booleanAttribute, computed, input } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { visuelDomaine } from '../../../core/data/domaine-visuel';

export type TaillePastille = 'xs' | 'sm' | 'md' | 'lg';

/** Diamètre du disque et taille de l'icône (px). */
const TAILLES: Record<TaillePastille, { disque: number; icone: number }> = {
  xs: { disque: 22, icone: 13 },
  sm: { disque: 34, icone: 18 },
  md: { disque: 52, icone: 26 },
  lg: { disque: 72, icone: 36 },
};

/**
 * Pastille d'un domaine : disque de sa couleur avec son icône blanche, puis son nom court.
 * - `empile` (défaut) : nom court sous le disque ;
 * - `ligne` : nom à droite du disque (listes, titres) ;
 * - `seul` : disque seul, avec le nom en aria-label.
 */
@Component({
  selector: 'app-domaine-pastille',
  imports: [LucideDynamicIcon],
  template: `
    <span
      class="disque"
      [style.--c]="visuel().couleur"
      [style.width.px]="dims().disque"
      [style.height.px]="dims().disque"
      [attr.role]="mode() === 'seul' ? 'img' : null"
      [attr.aria-label]="mode() === 'seul' ? libelle() : null"
      [attr.aria-hidden]="mode() === 'seul' ? null : 'true'"
      ><svg
        [lucideIcon]="visuel().icone"
        [size]="dims().icone"
        color="#fff"
        [strokeWidth]="1.75"
        aria-hidden="true"
      ></svg
    ></span>
    @if (mode() !== 'seul') {
      <span class="nom">{{ texte() }}</span>
    }
  `,
  styleUrl: './domaine-pastille.css',
  host: {
    '[class]': "'pastille pastille-' + mode() + ' pastille-' + taille()",
  },
})
export class DomainePastille {
  /** Identifiant du domaine (ia, cy…). */
  readonly domaine = input.required<string>();
  /** Nom complet : libellé accessible, et texte en mode `ligne` si `complet`. */
  readonly nom = input('');
  readonly taille = input<TaillePastille>('md');
  readonly mode = input<'empile' | 'ligne' | 'seul'>('empile');
  /** Affiche le nom complet au lieu du nom court. */
  readonly complet = input(false, { transform: booleanAttribute });

  protected readonly visuel = computed(() => visuelDomaine(this.domaine(), this.nom()));
  protected readonly dims = computed(() => TAILLES[this.taille()]);
  protected readonly libelle = computed(() => this.nom() || this.visuel().nomCourt);
  protected readonly texte = computed(() =>
    this.complet() && this.nom() ? this.nom() : this.visuel().nomCourt || this.nom(),
  );
}
