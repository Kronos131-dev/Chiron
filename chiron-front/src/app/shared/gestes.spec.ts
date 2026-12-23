import { describe, expect, it } from 'vitest';
import { demonstrationDe } from './gestes';

const demontrer = (nomEn: string, typeEquipement: string, mouvement = 'POUSSEE') =>
  demonstrationDe({ nomEn, typeEquipement, mouvement });

describe('demonstrationDe', () => {
  it("choisit le geste et l'agrès de l'exercice", () => {
    expect(demontrer('Barbell Squat', 'BARRE')).toEqual({ geste: 'squat', charge: 'barre' });
    expect(demontrer('Front Barbell Squat', 'BARRE')).toEqual({
      geste: 'squatAvant',
      charge: 'barre',
    });
    expect(demontrer('Dumbbell Bench Press', 'HALTERES')).toEqual({
      geste: 'developpeCouche',
      charge: 'halteres',
    });
    expect(demontrer('One-Arm Dumbbell Row', 'HALTERES')?.geste).toBe('rowingUnBras');
  });

  it('distingue les variantes proches', () => {
    const geste = (nomEn: string, equipement: string) => demontrer(nomEn, equipement)?.geste;

    expect(geste('Barbell Lunge', 'BARRE')).toBe('fenteAvantBarre');
    expect(geste('Barbell Walking Lunge', 'BARRE')).toBe('fenteMarcheeBarre');
    expect(geste('Barbell Split Squat', 'BARRE')).toBe('fenteBarre');
    expect(geste('Clean', 'BARRE')).toBe('epaule');
    expect(geste('Hang Clean', 'BARRE')).toBe('epauleDesHanches');
    expect(geste('Russian Twist', 'POIDS_DU_CORPS')).toBe('rotationRusse');
    expect(geste('Dumbbell Bench Press with Neutral Grip', 'HALTERES')).toBe('developpeNeutre');
  });

  it("montre l'agrès propre à l'exercice plutôt que celui de sa famille", () => {
    expect(demontrer('Trap Bar Deadlift', 'BARRE')?.charge).toBe('hexagonale');
    expect(demontrer('T-Bar Row with Handle', 'BARRE')?.charge).toBe('landmine');
    expect(demontrer('Ring Dips', 'ANNEAUX')?.charge).toBe('anneaux');
    expect(demontrer('Front Plate Raise', 'DISQUE')?.charge).toBe('disque');
  });

  it('laisse les photos aux variantes que nos gestes ne montrent pas', () => {
    expect(demontrer('Calf-Machine Shoulder Shrug', 'MACHINE')).toBeNull();
    expect(demontrer('Meadows Row', 'BARRE')).toBeNull();
    expect(demontrer('Archer Push-Up', 'POIDS_DU_CORPS')).toBeNull();
    expect(demontrer('Kettlebell Turkish Get-Up (Squat style)', 'KETTLEBELL')).toBeNull();
  });

  it("ne montre pas un geste avec un matériel qu'il ne connaît pas", () => {
    expect(demontrer('Plank', 'SANGLES')).toBeNull();
  });

  it('ne démontre ni étirement ni mobilité', () => {
    expect(demontrer('Superman', 'POIDS_DU_CORPS', 'ETIREMENT')).toBeNull();
  });
});
