import { describe, expect, it } from 'vitest';
import type { ExerciceForm } from './exercise-forms';
import {
  FicheDeCharge,
  chargesParDefaut,
  clesDeLaFaconDeNoter,
  cleUnitePoids,
  cleUniteReps,
  peutSeNoterDeDeuxFacons,
  poidsPourReps,
  ramener,
  tonnage,
  unRepMax,
} from './soulevement';

const CURL: FicheDeCharge = { typeEquipement: 'HALTERES', musclePrincipal: 'BICEPS', charges: 2 };
const SQUAT: FicheDeCharge = {
  typeEquipement: 'HALTERES',
  musclePrincipal: 'QUADRICEPS',
  charges: 2,
};
const PRESSE: FicheDeCharge = {
  typeEquipement: 'MACHINE',
  musclePrincipal: 'QUADRICEPS',
  charges: 1,
};
const BARRE: FicheDeCharge = { typeEquipement: 'BARRE', musclePrincipal: 'DOS', charges: 1 };

function exercice(charges: number | undefined, unilateral: boolean, poids: number): ExerciceForm {
  return {
    id: 'e',
    nom: 'e',
    charges,
    unilateral,
    series: [{ id: 's', poids, reps: 5, degressifs: [] }],
  };
}

describe('kilos soulevés', () => {
  it.each([
    ['barre au total', 1, false, 100, 500],
    ['deux haltères', 2, false, 30, 300],
    ['une haltère par bras', 1, true, 30, 300],
    ['fentes avec deux haltères', 2, true, 20, 400],
    ['machine assistée', 0, false, 25, 0],
    ['exercice enregistré avant ce réglage', undefined, false, 100, 500],
  ] as const)('%s', (_cas, charges, unilateral, poids, attendu) => {
    expect(tonnage([exercice(charges, unilateral, poids)])).toBe(attendu);
  });

  it('ajoute chaque palier d’une série dégressive', () => {
    const curl = exercice(2, false, 30);
    curl.series[0].degressifs = [{ id: 'd', poids: 20, reps: 5 }];

    expect(tonnage([curl])).toBe(500);
  });
});

describe('charge maximale estimée', () => {
  it.each([
    [100, 1, 100],
    [100, 5, 112.5],
    [100, 8, 118.14],
    [100, 10, 120.82],
    [100, 12, 123.01],
    [50, 30, 61.5],
    [0, 10, 0],
  ])('%d kg pour %d répétitions donnent %d kg', (poids, reps, attendu) => {
    expect(unRepMax({ poids, reps })).toBeCloseTo(attendu, 2);
  });

  it('retrouve exactement la charge pour un nombre de répétitions donné', () => {
    for (const reps of [1, 3, 5, 8, 10, 12]) {
      expect(poidsPourReps(unRepMax({ poids: 80, reps }), reps)).toBeCloseTo(80, 2);
    }
  });
});

describe('façon de noter', () => {
  it('traduit un poids noté au total en poids par haltère', () => {
    expect(ramener(60, { charges: 1 }, { charges: 2 })).toBe(30);
  });

  it('compare un bras seul au même bras dans le mouvement à deux', () => {
    expect(ramener(30, { charges: 2 }, { charges: 1, unilateral: true })).toBe(30);
  });

  it('ne garde qu’une haltère pour un bras, mais les deux pour une jambe', () => {
    expect(chargesParDefaut(CURL, true)).toBe(1);
    expect(chargesParDefaut(CURL, false)).toBe(2);
    expect(chargesParDefaut(SQUAT, true)).toBe(2);
    expect(chargesParDefaut(null, true)).toBe(1);
  });

  it('dit à quoi correspond le poids noté', () => {
    expect(cleUnitePoids({ charges: 2 }, CURL)).toBe('charge.kg.HALTERES');
    expect(cleUnitePoids({ charges: 1 }, CURL)).toBe('charge.kg.total');
    expect(cleUnitePoids({ charges: 1, unilateral: true }, CURL)).toBe('exCard.kg');
    expect(cleUnitePoids({ charges: 1 }, PRESSE)).toBe('charge.kg.total');
    expect(cleUnitePoids({ charges: 2 }, PRESSE)).toBe('charge.kg.MACHINE');
    expect(cleUnitePoids({ charges: 0 }, PRESSE)).toBe('charge.aide');
    expect(cleUnitePoids({ charges: 1 }, BARRE)).toBe('exCard.kg');
  });

  it('dit de quel côté sont comptées les répétitions', () => {
    expect(cleUniteReps({ unilateral: true }, CURL)).toBe('charge.reps.bras');
    expect(cleUniteReps({ unilateral: true }, PRESSE)).toBe('charge.reps.jambe');
    expect(cleUniteReps({ unilateral: true }, null)).toBe('charge.reps.cote');
    expect(cleUniteReps({}, CURL)).toBe('execution.reps');
  });

  it('résume la façon de noter d’une séance passée, sauf quand elle va de soi', () => {
    expect(clesDeLaFaconDeNoter({ charges: 2, unilateral: true }, SQUAT)).toEqual([
      'charge.kg.HALTERES',
      'charge.reps.jambe',
    ]);
    expect(clesDeLaFaconDeNoter({ charges: 1 }, BARRE)).toEqual([]);
  });

  it('ne propose le choix que là où il a un sens', () => {
    expect(peutSeNoterDeDeuxFacons({ charges: 2 }, CURL)).toBe(true);
    expect(peutSeNoterDeDeuxFacons({ charges: 1, unilateral: true }, CURL)).toBe(false);
    expect(peutSeNoterDeDeuxFacons({ charges: 1, unilateral: true }, PRESSE)).toBe(true);
    expect(peutSeNoterDeDeuxFacons({ charges: 0 }, PRESSE)).toBe(false);
    expect(peutSeNoterDeDeuxFacons({ charges: 1 }, BARRE)).toBe(false);
  });
});
