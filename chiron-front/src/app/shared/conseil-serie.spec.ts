import { describe, expect, it } from 'vitest';
import { PassagePrecedent } from '../service/chiron-api';
import { conseillerLaSerie } from './conseil-serie';
import { ExerciceForm, SerieForm, makeEmptyExercice } from './exercise-forms';

type Serie = [reps: number, poids: number, faite?: boolean];

const BARRE = { typeEquipement: 'BARRE', musclePrincipal: 'PECTORAUX' };
const HALTERES = { typeEquipement: 'HALTERES', musclePrincipal: 'BICEPS' };

function exercice(series: Serie[], reste: Partial<ExerciceForm> = {}): ExerciceForm {
  return {
    ...makeEmptyExercice('Développé couché', 12),
    charges: 1,
    ...reste,
    series: series.map(
      ([reps, poids, faite], id) =>
        ({ id, reps, poids, faite: !!faite, degressifs: [] }) as SerieForm,
    ),
  };
}

function passage(series: Serie[], charges = 1): PassagePrecedent {
  return {
    quand: '2026-12-20T18:00:00',
    exercice: {
      series: series.map(([reps, poids]) => ({ reps, poids })),
      unilateral: false,
      charges,
    },
  } as PassagePrecedent;
}

function conseil(
  forme: ExerciceForm,
  avant: PassagePrecedent | null = null,
  { fiche = BARRE, suitUnModele = false, chargeDAilleurs = false } = {},
) {
  return conseillerLaSerie({
    exercice: forme,
    serie: forme.series.find(({ faite }) => !faite),
    fiche,
    passage: avant,
    suitUnModele,
    chargeDAilleurs,
  });
}

describe('conseillerLaSerie', () => {
  it.each<[string, Serie, Serie, number | undefined]>([
    ['two reps above the target', [10, 80, true], [8, 80], 82.5],
    ['far above, one careful step at a time', [12, 100, true], [5, 100], 110],
    ['three reps short', [5, 80, true], [8, 80], 75],
    ['one rep short', [7, 80, true], [8, 80], undefined],
    ['the athlete already changed the load', [12, 80, true], [8, 85], undefined],
    ['long sets, where estimates mean nothing', [25, 20, true], [20, 20], undefined],
  ])('after a set: %s', (_, faite, suivante, attendu) => {
    expect(conseil(exercice([faite, suivante]))?.poids).toBe(attendu);
  });

  it('moves by at least one step, the one of the equipment', () => {
    expect(
      conseil(
        exercice([
          [10, 12, true],
          [8, 12],
        ]),
        null,
        { fiche: HALTERES },
      ),
    ).toEqual({
      raison: 'facile',
      repsFaites: 10,
      poids: 14,
      reps: 8,
    });
  });

  it('raises the load when every set succeeded last time', () => {
    expect(
      conseil(
        exercice([[8, 80]]),
        passage([
          [8, 80],
          [9, 80],
        ]),
      ),
    ).toEqual({
      raison: 'reussi',
      repsFaites: 8,
      poids: 82.5,
      reps: 8,
    });
  });

  it('follows the target of the programme, even below eight reps', () => {
    const cinqParCinq = passage([
      [5, 100],
      [5, 100],
    ]);

    expect(conseil(exercice([[5, 100]]), cinqParCinq)).toBeNull();
    expect(conseil(exercice([[5, 100]]), cinqParCinq, { suitUnModele: true })?.poids).toBe(102.5);
  });

  it('offers the load of this gym when the planned one comes from another', () => {
    const ici = passage([
      [10, 120],
      [8, 120],
    ]);

    expect(conseil(exercice([[10, 160]]), ici, { chargeDAilleurs: true })).toMatchObject({
      raison: 'salle',
      poids: 120,
      reps: 10,
    });
    expect(conseil(exercice([[10, 160]]), ici)).toBeNull();
    expect(conseil(exercice([[10, 130]]), ici, { chargeDAilleurs: true })).toBeNull();
  });

  it.each<[string, ExerciceForm, PassagePrecedent | null]>([
    [
      'uneven sets',
      exercice([[8, 80]]),
      passage([
        [8, 80],
        [6, 80],
      ]),
    ],
    [
      'a load already raised',
      exercice([[8, 90]]),
      passage([
        [8, 80],
        [8, 80],
      ]),
    ],
    ['a different way of counting', exercice([[8, 20]], { charges: 2 }), passage([[8, 20]])],
    ['no last time', exercice([[8, 80]]), null],
    ['body weight', exercice([[12, 0]]), passage([[12, 0]])],
    ['assistance', exercice([[8, 20]], { charges: 0 }), passage([[8, 20]], 0)],
    ['everything done', exercice([[8, 80, true]]), passage([[8, 80]])],
  ])('stays silent with %s', (_, forme, avant) => {
    expect(conseil(forme, avant)).toBeNull();
  });
});
