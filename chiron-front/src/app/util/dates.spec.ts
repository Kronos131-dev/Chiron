import { describe, expect, it } from 'vitest';
import { ilYA, jourIso, joursEcoules, momentDuJour } from './dates';

const MATIN = new Date(2026, 11, 22, 8, 30);

function lisible(texte: string): string {
  return texte.replaceAll('\u00a0', ' ');
}

describe('dates', () => {
  it.each([
    [3, 'nuit'],
    [8, 'matin'],
    [14, 'apresMidi'],
    [20, 'soir'],
  ])('à %i h, salue le bon moment', (heure, moment) => {
    expect(momentDuJour(new Date(2026, 11, 22, heure))).toBe(moment);
  });

  it('écrit le jour local, pas le jour UTC', () => {
    expect(jourIso(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });

  it('compte des jours de calendrier et non des tranches de 24 heures', () => {
    expect(joursEcoules('2026-12-21T23:50:00', MATIN)).toBe(1);
    expect(joursEcoules('2026-12-22T00:10:00', MATIN)).toBe(0);
  });

  it('parle comme un humain, en jours puis en semaines puis en mois', () => {
    expect(ilYA('2026-12-21T18:00:00', MATIN, 'fr')).toBe('hier');
    expect(lisible(ilYA('2026-12-13T18:00:00', MATIN, 'fr'))).toBe('il y a 9 jours');
    expect(lisible(ilYA('2026-12-01T18:00:00', MATIN, 'fr'))).toBe('il y a 3 semaines');
    expect(lisible(ilYA('2026-09-22T18:00:00', MATIN, 'en'))).toBe('3 months ago');
  });
});
