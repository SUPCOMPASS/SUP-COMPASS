import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { DataService } from '../../../../core/services/data.service';
import { ProfileService } from '../../../../core/services/profile.service';
import { QuizService } from '../../../../core/services/quiz.service';
import {
  NOTE_NEUTRE,
  SEUIL_PRUDENCE,
  classerDomaines,
  facteurAmplification,
  orienter,
} from '../../../../core/utils/matching';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { InfoBulle } from '../../../../shared/components/info-bulle/info-bulle';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { OrientationResultat } from '../../components/orientation-resultat/orientation-resultat';

type Phase = 'affirmations' | 'ambitions' | 'resultat';

/** Notes possibles pour une ambition. */
const NOTES_AMBITION = [0, 1, 2, 3, 4, 5];

@Component({
  selector: 'app-quiz',
  imports: [RouterLink, PageHeader, AsyncState, InfoBulle, OrientationResultat],
  templateUrl: './quiz.html',
  styleUrl: './quiz.css',
})
export class Quiz {
  protected readonly data = inject(DataService);
  private readonly quiz = inject(QuizService);
  private readonly profile = inject(ProfileService);
  protected readonly auth = inject(AuthService);

  /** Affirmations, échelle et écran des ambitions viennent de l'API (/api/quiz). */
  protected readonly questions = computed(() =>
    [...(this.data.quizAtlas()?.affirmations ?? [])].sort((a, b) => a.ordre - b.ordre),
  );
  protected readonly choix = computed(() => this.data.quizAtlas()?.echelle ?? []);
  protected readonly ecranAmbitions = computed(() => this.data.quizAtlas()?.ambitions ?? null);
  protected readonly notesAmbition = NOTES_AMBITION;

  protected readonly phase = signal<Phase>('affirmations');
  protected readonly etape = signal(0);
  protected readonly reponses = signal<Record<string, number>>({});
  /** Notes d'ambitions par id d'ambition. */
  protected readonly reponsesAmbitions = signal<Record<string, number>>({});
  /** Ambitions finalement retenues (null : étape passée). */
  private readonly ambitionsRetenues = signal<number[] | null>(null);
  protected readonly prendreAmbitions = signal(false);

  protected readonly sauvegarde = signal(false);
  protected readonly sauvegardeEnCours = signal(false);
  protected readonly erreur = signal('');

  protected readonly question = computed(() => this.questions()[this.etape()]);
  protected readonly progression = computed(() =>
    Math.round((this.etape() / Math.max(1, this.questions().length)) * 100),
  );
  protected readonly reponseCourante = computed(() => {
    const q = this.question();
    return q ? this.reponses()[q.id] : undefined;
  });
  protected readonly ambitionsCompletes = computed(() =>
    this.data.ambitions().every((a) => a.id in this.reponsesAmbitions()),
  );

  /** Notes calculées dans l'ordre des critères de l'atlas (une décimale). */
  private readonly notes = computed(() => {
    const criteres = this.data.criteres.items();
    const parCritere = this.quiz.calculer(this.reponses(), criteres, this.questions());
    return criteres.map((c) => parCritere[c.id] ?? NOTE_NEUTRE);
  });

  private readonly ambitionsCalcul = computed(() =>
    this.prendreAmbitions() ? this.ambitionsRetenues() : null,
  );
  private readonly classement = computed(() =>
    classerDomaines(
      this.notes(),
      this.data.domaines.items(),
      this.ambitionsCalcul(),
      this.data.quizAtlas()?.poidsAmbitions,
    ),
  );
  /** Réponses très prudentes (compétences ou ambitions) : accentuées, et signalées sur le résultat. */
  protected readonly prudent = computed(() => {
    const a = this.ambitionsCalcul();
    return (
      facteurAmplification(this.notes()) > SEUIL_PRUDENCE ||
      (a !== null && facteurAmplification(a) > SEUIL_PRUDENCE)
    );
  });
  protected readonly orientation = computed(() =>
    orienter(this.notes(), this.classement(), this.data.combinaisons.items()),
  );
  /** Les 3 domaines techniques les plus proches (sans pourcentage : seul l'Atlas en affiche). */
  protected readonly proches = computed(() =>
    this.classement()
      .filter((d) => d.domaine.type !== 'passerelle')
      .slice(0, 3),
  );
  protected readonly aDesAmbitions = computed(() => this.ambitionsRetenues() !== null);

  protected repondre(valeur: number): void {
    const q = this.question();
    if (q) this.reponses.update((r) => ({ ...r, [q.id]: valeur }));
  }

  protected noterAmbition(id: string, valeur: number): void {
    this.reponsesAmbitions.update((r) => ({ ...r, [id]: valeur }));
  }

  protected suivant(): void {
    if (this.reponseCourante() === undefined) return;
    if (this.etape() < this.questions().length - 1) {
      this.etape.update((e) => e + 1);
    } else if (this.data.ambitions().length) {
      this.phase.set('ambitions');
    } else {
      this.terminer(null);
    }
  }

  protected precedent(): void {
    if (this.phase() === 'ambitions') this.phase.set('affirmations');
    else if (this.etape() > 0) this.etape.update((e) => e - 1);
  }

  protected validerAmbitions(): void {
    if (!this.ambitionsCompletes()) return;
    const r = this.reponsesAmbitions();
    this.terminer(this.data.ambitions().map((a) => r[a.id] ?? 0));
  }

  protected passerAmbitions(): void {
    this.terminer(null);
  }

  protected basculerAmbitions(event: Event): void {
    const valeur = (event.target as HTMLInputElement).checked;
    this.prendreAmbitions.set(valeur);
    this.quiz.basculerAmbitions(valeur);
    this.sauvegarde.set(false);
  }

  protected recommencer(): void {
    this.reponses.set({});
    this.reponsesAmbitions.set({});
    this.ambitionsRetenues.set(null);
    this.etape.set(0);
    this.phase.set('affirmations');
    this.sauvegarde.set(false);
    this.erreur.set('');
  }

  /** Remplit l'atlas automatiquement avec les notes calculées. */
  private terminer(ambitions: number[] | null): void {
    this.ambitionsRetenues.set(ambitions);
    this.prendreAmbitions.set(ambitions !== null);
    this.quiz.enregistrer(
      this.quiz.calculer(this.reponses(), this.data.criteres.items(), this.questions()),
      ambitions,
    );
    this.phase.set('resultat');
  }

  protected async sauvegarder(): Promise<void> {
    const o = this.orientation();
    const classement = this.classement()
      .filter((r) => r.domaine.type !== 'passerelle')
      .map((r) => ({ domaineId: r.domaine.id, match: r.match }));
    this.sauvegardeEnCours.set(true);
    this.erreur.set('');
    try {
      await this.profile.saveResultat({
        notes: this.notes(),
        ambitions: this.ambitionsCalcul(),
        resultat: o.type === 'uniforme' ? null : o.id,
        classement,
      });
      this.sauvegarde.set(true);
    } catch (e) {
      this.erreur.set(e instanceof Error ? e.message : 'La sauvegarde a échoué.');
    } finally {
      this.sauvegardeEnCours.set(false);
    }
  }
}
