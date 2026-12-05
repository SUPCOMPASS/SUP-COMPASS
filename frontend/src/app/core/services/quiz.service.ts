import { Injectable, computed, inject, signal } from '@angular/core';
import { AffirmationQuiz, Critere } from '../models/models';
import { NOTE_NEUTRE } from '../utils/matching';
import { StorageService } from './storage.service';

const CLE = 'quiz.v4';

/** Résultat du quiz gardé dans le navigateur. */
type Sauvegarde = {
  notes: Record<string, number>;
  /** 11 notes d'ambitions (ordre des ambitions), ou null si l'étape a été passée. */
  ambitions: number[] | null;
  /** Interrupteur « Prendre en compte mes ambitions ». */
  prendreAmbitions: boolean;
};

/** Moyenne gardée avec une décimale. */
const uneDecimale = (x: number) => Math.round(x * 10) / 10;

/**
 * Résultat du quiz : une note (0 à 5, une décimale) par critère et, si l'étudiant ne les a pas passées,
 * ses 11 ambitions. Sert à pré-remplir l'Atlas. Stocké dans le navigateur (sans compte requis) ;
 * relu après le 1er rendu pour l'hydratation SSR.
 */
@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly storage = inject(StorageService);
  private restored = false;

  /** Notes par id de critère, ou null tant que le quiz n'a pas été passé. */
  readonly notes = signal<Record<string, number> | null>(null);
  readonly ambitions = signal<number[] | null>(null);
  readonly prendreAmbitions = signal(false);
  readonly aResultat = computed(() => this.notes() !== null);

  restore(): void {
    if (this.restored) return;
    this.restored = true;
    const s = this.storage.get<Sauvegarde>(CLE);
    if (!s?.notes) return;
    this.notes.set(s.notes);
    this.ambitions.set(s.ambitions ?? null);
    this.prendreAmbitions.set(!!s.ambitions && s.prendreAmbitions !== false);
  }

  /** Moyenne des réponses par critère (une décimale) ; un critère sans réponse reste neutre. */
  calculer(
    reponses: Record<string, number>,
    criteres: Critere[],
    affirmations: AffirmationQuiz[],
  ): Record<string, number> {
    const resultat: Record<string, number> = {};
    // Si les critères ne sont pas encore chargés depuis l'API, on se base sur ceux des questions.
    const ids = criteres.length
      ? criteres.map((c) => c.id)
      : [...new Set(affirmations.map((q) => q.critere))];
    for (const id of ids) {
      const valeurs = affirmations
        .filter((q) => q.critere === id && q.id in reponses)
        .map((q) => reponses[q.id]);
      resultat[id] = valeurs.length
        ? uneDecimale(valeurs.reduce((a, b) => a + b, 0) / valeurs.length)
        : NOTE_NEUTRE;
    }
    return resultat;
  }

  /** Enregistre le résultat ; ambitions = null quand l'étape a été passée. */
  enregistrer(notes: Record<string, number>, ambitions: number[] | null = null): void {
    this.restored = true;
    this.notes.set(notes);
    this.ambitions.set(ambitions);
    this.prendreAmbitions.set(ambitions !== null);
    this.sauver();
  }

  /** Interrupteur « Prendre en compte mes ambitions » (gardé pour l'Atlas). */
  basculerAmbitions(valeur: boolean): void {
    this.prendreAmbitions.set(valeur);
    if (this.notes()) this.sauver();
  }

  reinitialiser(): void {
    this.notes.set(null);
    this.ambitions.set(null);
    this.prendreAmbitions.set(false);
    this.storage.remove(CLE);
  }

  private sauver(): void {
    const notes = this.notes();
    if (!notes) return;
    this.storage.set(CLE, {
      notes,
      ambitions: this.ambitions(),
      prendreAmbitions: this.prendreAmbitions(),
    } satisfies Sauvegarde);
  }
}
