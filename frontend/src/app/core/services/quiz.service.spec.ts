import { TestBed } from '@angular/core/testing';
import { testProviders } from '../../../testing/test-providers';
import { AffirmationQuiz, Critere } from '../models/models';
import { QuizService } from './quiz.service';

const criteres = [{ id: 'maths' }, { id: 'code' }] as Critere[];
const affirmations = [
  { id: 'q1', critere: 'maths' },
  { id: 'q2', critere: 'maths' },
  { id: 'q3', critere: 'code' },
] as AffirmationQuiz[];

describe('QuizService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
  });

  it('garde la moyenne avec une décimale ; un critère sans réponse reste neutre', () => {
    const quiz = TestBed.inject(QuizService);
    expect(quiz.calculer({ q1: 3, q2: 4 }, criteres, affirmations)).toEqual({
      maths: 3.5,
      code: 3,
    });
  });

  it('passer les ambitions les désactive ; les donner les active', () => {
    const quiz = TestBed.inject(QuizService);
    quiz.enregistrer({ maths: 4 }, null);
    expect(quiz.prendreAmbitions()).toBe(false);
    quiz.enregistrer({ maths: 4 }, Array<number>(11).fill(2));
    expect(quiz.prendreAmbitions()).toBe(true);
    expect(quiz.ambitions()?.length).toBe(11);
  });
});
