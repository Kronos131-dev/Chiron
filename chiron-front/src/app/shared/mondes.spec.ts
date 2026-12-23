import { describe, expect, it } from 'vitest';
import { PerformanceExercise } from '../service/chiron-api';
import { mondeDuNiveau, niveauValide, rangSuivant } from './mondes';
import { TIERS } from './tiers';

const exercice = (nom: string, tierLevel: number): PerformanceExercise => ({
  exerciseType: nom,
  nom,
  poids: null,
  nombreReps: null,
  rm1Estime: null,
  ratioPerformance: null,
  tier: '',
  tierLevel,
  tierCategorie: '',
  recordedAt: '2026-12-01T10:00:00',
});

describe('mondes', () => {
  it('ramène un niveau absent ou hors échelle entre 1 et 8', () => {
    expect([null, undefined, 0, 4, 12].map(niveauValide)).toEqual([1, 1, 1, 4, 8]);
  });

  it('donne à chaque niveau un monde', () => {
    const niveaux = TIERS.map(({ level }) => level);
    expect(niveaux.map((niveau) => mondeDuNiveau(niveau).niveau)).toEqual(niveaux);
  });

  it('compte les paliers manquants sur les trois meilleurs exercices', () => {
    const performances = [
      exercice('squat', 6),
      exercice('traction', 2),
      exercice('couché', 5),
      exercice('terre', 5),
    ];
    const suivant = rangSuivant(5, performances)!;
    expect(suivant.nom).toBe('Héros');
    expect(suivant.paliersManquants).toBe(2);
    expect(suivant.exercices.map(({ nom }) => nom)).toEqual(['squat', 'couché', 'terre']);
  });

  it("n'annonce rien au sommet ni sans performance", () => {
    expect(rangSuivant(8, [exercice('squat', 8)])).toBeNull();
    expect(rangSuivant(1, [])).toBeNull();
  });
});
