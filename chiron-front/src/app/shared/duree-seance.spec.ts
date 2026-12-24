import { describe, expect, it } from 'vitest';
import { minutesDeSeance } from './duree-seance';

const SQUAT = { cardioType: null };
const SORTIE = { cardioType: 'COURSE_EXTERIEUR' };

function seance(minutes: number, ...exercices: { cardioType: string | null }[]) {
  const debut = new Date('2026-12-21T18:00:00');
  return {
    startTime: debut.toISOString(),
    endTime: new Date(debut.getTime() + minutes * 60_000).toISOString(),
    exercices,
  };
}

describe('minutesDeSeance', () => {
  it('garde une séance de musculation jusqu’à quatre heures', () => {
    expect(minutesDeSeance(seance(240, SQUAT))).toBe(240);
    expect(minutesDeSeance(seance(241, SQUAT))).toBeNull();
  });

  it('garde une séance de cardio jusqu’à vingt-quatre heures', () => {
    expect(minutesDeSeance(seance(600, SORTIE))).toBe(600);
    expect(minutesDeSeance(seance(1440, SORTIE))).toBe(1440);
    expect(minutesDeSeance(seance(1441, SORTIE))).toBeNull();
  });

  it('juge une séance mixte ou vide comme de la musculation', () => {
    expect(minutesDeSeance(seance(300, SQUAT, SORTIE))).toBeNull();
    expect(minutesDeSeance(seance(300))).toBeNull();
  });

  it('ne connaît pas la durée d’une séance sans heure de fin', () => {
    expect(minutesDeSeance({ ...seance(60, SQUAT), endTime: null })).toBeNull();
  });
});
