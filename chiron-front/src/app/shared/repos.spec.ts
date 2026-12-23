import { describe, expect, it } from 'vitest';
import { ExerciceForm } from './exercise-forms';
import { dureeDuRepos } from './repos';

const exercice = (id: number, reposSecondes: number | null = null): ExerciceForm => ({
  id,
  nom: `Exercice ${id}`,
  reposSecondes,
  series: [],
});

describe('dureeDuRepos', () => {
  const seance = [1, 2, 3, 4, 5, 6].map((id) => exercice(id));
  const prefs = { defaut: 180, lourd: 240, fin: 90 };

  it('prend la durée générale quand rien de particulier ne s’applique', () => {
    expect(dureeDuRepos(prefs, seance, seance[0], { reps: 10 })).toBe(180);
  });

  it('allonge après une série lourde, même en fin de séance', () => {
    expect(dureeDuRepos(prefs, seance, seance[0], { reps: 5 })).toBe(240);
    expect(dureeDuRepos(prefs, seance, seance[5], { reps: 3 })).toBe(240);
  });

  it('change de durée sur le dernier tiers des exercices', () => {
    expect(dureeDuRepos(prefs, seance, seance[3], { reps: 12 })).toBe(180);
    expect(dureeDuRepos(prefs, seance, seance[4], { reps: 12 })).toBe(90);
  });

  it('laisse le dernier mot au réglage de l’exercice', () => {
    expect(dureeDuRepos(prefs, seance, exercice(6, 60), { reps: 3 })).toBe(60);
  });
});
