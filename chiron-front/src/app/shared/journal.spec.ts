import { describe, expect, it } from 'vitest';
import { SanteActiviteDto } from '../service/chiron-api';
import { activitesParSeance, joursDuMois, lireSeance, moisDecale } from './journal';

function seance(startTime: string, poids = 100) {
  return lireSeance({
    id: 1,
    titre: 'Push',
    startTime,
    endTime: null,
    exercices: [{ nom: 'Développé', series: [{ poids, reps: 10 }] }],
  });
}

describe('journal', () => {
  it('ne mélange pas deux années qui partagent le même mois', () => {
    const jours = joursDuMois('2026-01', [
      seance('2026-01-05T18:00:00'),
      seance('2025-01-05T18:00:00'),
    ]);

    expect(jours.flatMap((jour) => jour?.seances ?? [])).toHaveLength(1);
  });

  it('fait commencer la semaine le lundi', () => {
    const dimanchePremier = joursDuMois('2026-02', []);

    expect(dimanchePremier.slice(0, 7).map((jour) => jour?.numero ?? null)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      1,
    ]);
    expect(dimanchePremier.at(-1)?.numero).toBe(28);
  });

  it('chauffe les jours selon la charge soulevée', () => {
    const jours = joursDuMois('2026-12', [
      seance('2026-12-01T18:00:00', 200),
      seance('2026-12-02T18:00:00', 50),
    ]);
    const chaleur = (numero: number) => jours.find((jour) => jour?.numero === numero)!.chaleur;

    expect(chaleur(1)).toBe(1);
    expect(chaleur(2)).toBeGreaterThan(chaleur(3));
    expect(chaleur(3)).toBe(0);
  });

  it("franchit le changement d'année", () => {
    expect(moisDecale('2026-01', -1)).toBe('2025-12');
    expect(moisDecale('2026-12', 1)).toBe('2027-01');
  });

  it('ne donne pas de durée à une séance oubliée ouverte', () => {
    const exercices = [{ nom: 'Développé', series: [{ poids: 100, reps: 10 }] }];
    const lue = lireSeance({
      id: 1,
      startTime: '2026-12-21T18:00:00',
      endTime: '2026-12-22T08:00:00',
      exercices,
    });

    expect(lue.minutes).toBeNull();
  });

  it('ignore les activités de montre sans séance', () => {
    const activites = [
      { id: 1, seanceId: null },
      { id: 2, seanceId: 7 },
    ] as SanteActiviteDto[];

    expect([...activitesParSeance(activites).keys()]).toEqual([7]);
  });
});
