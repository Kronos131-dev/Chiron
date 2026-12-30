import { describe, expect, it } from 'vitest';
import type { ActionSeance } from '../service/chiron-api';
import type { ExerciceForm } from './exercise-forms';
import { placerApresLeBloc } from './seance-active';
import { resituer } from './suivi-seance';

const exercice = (id: string | number, series: string[] = [], blockId?: number): ExerciceForm => ({
  id,
  nom: String(id),
  blockId,
  series: series.map((serie) => ({ id: serie, poids: null, reps: 8, degressifs: [] })),
});
const action = (reste: Partial<ActionSeance>) => reste as ActionSeance;
const REPERES = [
  { id: '1', series: ['a', 'b'] },
  { id: '2', series: ['c'] },
];

describe('resituer', () => {
  it("retrouve l'exercice et la série visés après un déplacement", () => {
    const maintenant = [exercice(2, ['c']), exercice('neuf'), exercice(1, ['z', 'a', 'b'])];

    expect(
      resituer(
        {
          reperes: REPERES,
          actions: [
            action({ cible: 1, serie: 2 }),
            action({ cible: null }),
            action({ cible: 3, avec: 2 }),
          ],
        },
        maintenant,
      ),
    ).toEqual([
      { cible: 3, avec: undefined, serie: 3 },
      { cible: null, avec: undefined, serie: null },
      { cible: 4, avec: 1, serie: null },
    ]);
  });

  it.each([
    ["l'exercice", { cible: 2 }],
    ["l'autre exercice", { cible: 1, avec: 2 }],
    ['la série', { cible: 1, serie: 2 }],
  ])('refuse quand %s a disparu', (_, visee) => {
    expect(
      resituer({ reperes: REPERES, actions: [action(visee)] }, [exercice(1, ['a'])]),
    ).toBeNull();
  });
});

describe('placerApresLeBloc', () => {
  it('ne coupe pas un superset', () => {
    const [a, b, c, neuf] = [
      exercice('a', [], 1),
      exercice('b', [], 1),
      exercice('c'),
      exercice('n'),
    ];

    expect(placerApresLeBloc([a, b, c, neuf], neuf, 'a')).toEqual([a, b, neuf, c]);
  });
});
