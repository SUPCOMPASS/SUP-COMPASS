import { Component, computed, inject, signal } from '@angular/core';
import { DomainePastille } from '../../../../shared/components/domaine-pastille/domaine-pastille';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { DataService } from '../../../../core/services/data.service';
import { ProfileService } from '../../../../core/services/profile.service';
import { QuizService } from '../../../../core/services/quiz.service';
import {
  DomaineScore,
  MAX_NOTE,
  NOTE_NEUTRE,
  classerDomaines,
  orienter,
} from '../../../../core/utils/matching';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { OrientationResultat } from '../../components/orientation-resultat/orientation-resultat';

/** Géométrie du radar (repère SVG) */
const CX = 150;
const CY = 150;
const RADIUS = 105;
const LABEL_RADIUS = 125;

/** Note affichée avec une décimale, à la française (3,5). */
export const formatNote = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

@Component({
  selector: 'app-atlas',
  imports: [DomainePastille, RouterLink, PageHeader, AsyncState, InfoBulle, OrientationResultat],
  templateUrl: './atlas.html',
  styleUrl: './atlas.css',
})
export class Atlas {
  protected readonly data = inject(DataService);
  private readonly profile = inject(ProfileService);
  private readonly quiz = inject(QuizService);
  protected readonly auth = inject(AuthService);

  protected readonly criteres = this.data.criteres.items;
  protected readonly ambitions = this.data.ambitions;
  protected readonly formatNote = formatNote;

  /** Curseurs déplacés à la main ; tant qu'ils ne le sont pas, on part du quiz, sinon du neutre. */
  protected readonly scores = signal<number[]>([]);
  protected readonly scoresAmbitions = signal<number[]>([]);
  /** Vrai si l'atlas est pré-rempli par le quiz et que l'utilisateur n'a encore rien modifié. */
  protected readonly depuisQuiz = computed(
    () => this.quiz.aResultat() && this.scores().length === 0,
  );
  /** Interrupteur « Prendre en compte mes ambitions » (partagé avec le résultat du quiz). */
  protected readonly prendreAmbitions = this.quiz.prendreAmbitions;
  protected readonly saved = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal('');

  private readonly count = computed(() => this.criteres().length);
  private readonly valeurs = computed(() => {
    const quiz = this.quiz.notes();
    return this.criteres().map((c, i) => this.scores()[i] ?? quiz?.[c.id] ?? NOTE_NEUTRE);
  });
  private readonly valeursAmbitions = computed(() => {
    const quiz = this.quiz.ambitions();
    return this.ambitions().map((_, i) => this.scoresAmbitions()[i] ?? quiz?.[i] ?? NOTE_NEUTRE);
  });

  /** Classement de tous les domaines, recalculé en direct à chaque mouvement de curseur. */
  private readonly classement = computed<DomaineScore[]>(() =>
    classerDomaines(
      this.valeurs(),
      this.data.domaines.items(),
      this.prendreAmbitions() ? this.valeursAmbitions() : null,
      this.data.quizAtlas()?.poidsAmbitions,
    ),
  );
  /** Domaines techniques seulement (Management n'est jamais classé seul). */
  protected readonly rankedDomaines = computed(() =>
    this.classement().filter((d) => d.domaine.type !== 'passerelle'),
  );
  protected readonly orientation = computed(() =>
    orienter(this.valeurs(), this.classement(), this.data.combinaisons.items()),
  );

  /** Domaine arrivé en tête (pointillés sur le radar). */
  protected readonly topDomaine = computed(() => this.rankedDomaines()[0]?.domaine ?? null);

  protected readonly gridPolygons = computed(() =>
    [1, 2, 3, 4, 5].map((niveau) => this.polygon(this.criteres().map(() => niveau))),
  );

  protected readonly axisLabels = computed(() =>
    this.criteres().map((critere, i) => {
      const angle = this.angle(i);
      const cos = Math.cos(angle);
      return {
        label: critere.label,
        x: +(CX + LABEL_RADIUS * cos).toFixed(1),
        y: +(CY + LABEL_RADIUS * Math.sin(angle) + 4).toFixed(1),
        anchor: cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle',
      };
    }),
  );

  protected readonly userPolygon = computed(() => this.polygon(this.valeurs()));
  protected readonly topPolygon = computed(() => this.polygon(this.topDomaine()?.profil ?? []));

  /** Note actuelle du critère n° `index`. */
  protected note(index: number): number {
    return this.valeurs()[index];
  }

  protected noteAmbition(index: number): number {
    return this.valeursAmbitions()[index];
  }

  protected updateScore(index: number, event: Event): void {
    const next = [...this.valeurs()];
    next[index] = Number((event.target as HTMLInputElement).value);
    this.saved.set(false);
    this.scores.set(next);
  }

  protected updateAmbition(index: number, event: Event): void {
    const next = [...this.valeursAmbitions()];
    next[index] = Number((event.target as HTMLInputElement).value);
    this.saved.set(false);
    this.scoresAmbitions.set(next);
  }

  protected basculerAmbitions(event: Event): void {
    this.quiz.basculerAmbitions((event.target as HTMLInputElement).checked);
    this.saved.set(false);
  }

  /** Revient à un atlas vierge (efface le quiz). */
  protected reset(): void {
    this.quiz.reinitialiser();
    this.scores.set([]);
    this.scoresAmbitions.set([]);
    this.saved.set(false);
  }

  /** Enregistre le profil dans « Mon profil » (utilisateur connecté). */
  protected async save(): Promise<void> {
    const o = this.orientation();
    const classement = this.rankedDomaines().map((r) => ({
      domaineId: r.domaine.id,
      match: r.match,
    }));
    this.saving.set(true);
    this.saveError.set('');
    try {
      await this.profile.saveResultat({
        notes: this.valeurs(),
        ambitions: this.prendreAmbitions() ? this.valeursAmbitions() : null,
        resultat: o.type === 'uniforme' ? null : o.id,
        classement,
      });
      this.saved.set(true);
    } catch (e) {
      this.saveError.set(e instanceof Error ? e.message : 'La sauvegarde a échoué.');
    } finally {
      this.saving.set(false);
    }
  }

  private angle(index: number): number {
    return -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(this.count(), 1);
  }

  private polygon(values: number[]): string {
    return values
      .map((val, i) => {
        const r = (RADIUS * val) / MAX_NOTE;
        return `${(CX + r * Math.cos(this.angle(i))).toFixed(1)},${(CY + r * Math.sin(this.angle(i))).toFixed(1)}`;
      })
      .join(' ');
  }
}
