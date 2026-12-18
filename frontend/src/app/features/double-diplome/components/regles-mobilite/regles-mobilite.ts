import { Component, computed, input } from '@angular/core';
import { LucideDynamicIcon, LucideTriangleAlert } from '@lucide/angular';
import { MobiliteRegles } from '../../../../core/models/models';
import { estRegleExclusion } from '../../../../core/utils/programmes';

/** Règlement commun des mobilités, replié ; les règles d'exclusion sont mises en avant. */
@Component({
  selector: 'app-regles-mobilite',
  imports: [LucideDynamicIcon],
  templateUrl: './regles-mobilite.html',
  styleUrl: './regles-mobilite.css',
})
export class ReglesMobilite {
  readonly regles = input.required<MobiliteRegles>();

  protected readonly alerte = LucideTriangleAlert.icon;
  /** Exclusions d'abord, puis les autres règles dans l'ordre du règlement. */
  protected readonly exclusions = computed(() => this.regles().regles.filter(estRegleExclusion));
  protected readonly autres = computed(() =>
    this.regles().regles.filter((r) => !estRegleExclusion(r)),
  );
}
