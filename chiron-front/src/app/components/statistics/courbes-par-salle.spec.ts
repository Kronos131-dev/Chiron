import { describe, expect, it } from 'vitest';
import { ExerciseProgressPoint, Salle } from '../../service/chiron-api';
import { courbesParSalle } from './courbes-par-salle';

const salle = (id: number, nom: string, seances: number): Salle => ({
  id,
  nom,
  seances,
  exercices: [],
  derniereFois: null,
});
const point = (chargeMax: number, salleId: number | null): ExerciseProgressPoint => ({
  date: '2026-12-01',
  chargeMax,
  e1rm: chargeMax,
  volume: chargeMax,
  salleId,
});
const BASIC = salle(1, 'Basic-Fit', 40);
const BUREAU = salle(2, 'Bureau', 5);
const charges = (points: (ExerciseProgressPoint | null)[]) =>
  points.map((valeur) => valeur?.chargeMax ?? null);

describe('courbesParSalle', () => {
  it('donne une courbe à chaque salle, dans l’ordre où elles ont été créées', () => {
    const courbes = courbesParSalle([point(170, 1), point(120, 2), point(175, 1)], [BUREAU, BASIC]);

    expect(courbes.map(({ salle }) => salle)).toEqual(['Basic-Fit', 'Bureau']);
    expect(courbes.map(({ points }) => charges(points))).toEqual([
      [170, null, 175],
      [null, 120, null],
    ]);
  });

  it('range à part les séances sans salle, dès que deux salles se comparent', () => {
    const courbes = courbesParSalle(
      [point(150, null), point(170, 1), point(120, 2)],
      [BASIC, BUREAU],
    );

    expect(courbes.at(-1)).toMatchObject({ salle: null, rang: null });
    expect(charges(courbes.at(-1)!.points)).toEqual([150, null, null]);
  });

  it('garde une seule courbe pour une seule salle, ou quand la charge vaut partout', () => {
    expect(courbesParSalle([point(150, null), point(170, 1)], [BASIC, BUREAU])).toEqual([]);
    expect(courbesParSalle([point(90, null), point(95, null)], [BASIC, BUREAU])).toEqual([]);
  });

  it('garde la couleur d’une salle, quel que soit l’exercice ou le nombre de séances', () => {
    const hotel = salle(3, 'Hôtel', 90);
    const [, enTroisieme] = courbesParSalle([point(170, 1), point(120, 3)], [BASIC, BUREAU, hotel]);

    expect(enTroisieme).toMatchObject({ salle: 'Hôtel', rang: 2 });
  });

  it('réunit avec les autres séances les salles au-delà de la cinquième', () => {
    const salles = [1, 2, 3, 4, 5, 6].map((id) => salle(id, `Salle ${id}`, id === 2 ? 0 : 10));
    const courbes = courbesParSalle([point(170, 1), point(120, 2), point(140, 6)], salles);

    expect(courbes.map(({ salle }) => salle)).toEqual(['Salle 1', 'Salle 6', null]);
    expect(charges(courbes.at(-1)!.points)).toEqual([null, 120, null]);
  });
});
