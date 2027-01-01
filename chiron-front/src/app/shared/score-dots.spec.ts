import { describe, expect, it } from 'vitest';
import { coefficientDots, rm1PourScoreDots, scoreDots } from './score-dots';

describe('score DOTS', () => {
  it('reproduit les coefficients officiels homme', () => {
    expect(coefficientDots(60, 'HOMME')).toBeCloseTo(0.844, 3);
    expect(coefficientDots(80, 'HOMME')).toBeCloseTo(0.6895, 3);
    expect(coefficientDots(100, 'HOMME')).toBeCloseTo(0.6155, 3);
    expect(coefficientDots(120, 'HOMME')).toBeCloseTo(0.5743, 3);
  });

  it('reproduit les coefficients officiels femme', () => {
    expect(coefficientDots(50, 'FEMME')).toBeCloseTo(1.253, 3);
    expect(coefficientDots(60, 'FEMME')).toBeCloseTo(1.1085, 3);
    expect(coefficientDots(75, 'FEMME')).toBeCloseTo(0.974, 3);
  });

  it('prend la moyenne pour AUTRE et se replie sur HOMME si non renseigné', () => {
    const moyenne = 0.5 * (coefficientDots(70, 'HOMME') + coefficientDots(70, 'FEMME'));
    expect(coefficientDots(70, 'AUTRE')).toBeCloseTo(moyenne, 4);
    expect(coefficientDots(80, null)).toBe(coefficientDots(80, 'HOMME'));
    expect(coefficientDots(80, undefined)).toBe(coefficientDots(80, 'HOMME'));
  });

  it('borne les poids extrêmes et rend zéro sur les entrées invalides', () => {
    expect(coefficientDots(30, 'HOMME')).toBe(coefficientDots(40, 'HOMME'));
    expect(coefficientDots(250, 'HOMME')).toBe(coefficientDots(210, 'HOMME'));
    expect(coefficientDots(180, 'FEMME')).toBe(coefficientDots(150, 'FEMME'));
    expect(scoreDots(0, 80, 'HOMME')).toBe(0);
    expect(scoreDots(100, 0, 'HOMME')).toBe(0);
  });

  it('inverse exactement le score en 1RM cible', () => {
    const score = scoreDots(120, 80, 'HOMME');
    expect(rm1PourScoreDots(score, 80, 'HOMME')).toBeCloseTo(120, 2);

    const scoreFemme = scoreDots(75, 60, 'FEMME');
    expect(rm1PourScoreDots(scoreFemme, 60, 'FEMME')).toBeCloseTo(75, 2);
  });
});
