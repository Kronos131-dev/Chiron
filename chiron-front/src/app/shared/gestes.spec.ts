import { describe, expect, it } from 'vitest';
import catalogue from '../../../scripts/poses/catalogue.json';
import { MOUVEMENTS } from '../components/ui/achille/mouvements';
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
      geste: 'developpeCoucheHalteres',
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
    expect(geste('Power Clean', 'BARRE')).toBe('epaulePuissance');
    expect(geste('Stiff-Legged Barbell Deadlift', 'BARRE')).toBe('souleveJambesTendues');
    expect(geste('Wide-Grip Barbell Bench Press', 'BARRE')).toBe('developpeCoucheLarge');
    expect(geste('Dips - Triceps Version', 'POIDS_DU_CORPS')).toBe('dipsTriceps');
    expect(geste('Russian Twist', 'POIDS_DU_CORPS')).toBe('rotationRusse');
    expect(geste('Dumbbell Bench Press with Neutral Grip', 'HALTERES')).toBe('developpeNeutre');
  });

  it('donne à la corde, au V et au triangle chacun son geste', () => {
    const geste = (nomEn: string, equipement: string) => demontrer(nomEn, equipement)?.geste;

    expect(geste('Triceps Pushdown - Rope Attachment', 'POULIE')).toBe('extensionPoulieCorde');
    expect(geste('Triceps Pushdown - V-Bar Attachment', 'POULIE')).toBe('extensionPoulieEtrier');
    expect(geste('Triceps Pushdown', 'POULIE')).toBe('extensionPoulie');
    expect(geste('V-Bar Pulldown', 'POULIE')).toBe('tirageTriangle');
    expect(geste('Shoulder-Width Neutral-Grip Bar Lat Pulldown', 'POULIE')).toBe('tirageNeutre');
    expect(geste('EZ-Bar Curl', 'BARRE')).toBe('curlBarreCoudee');
    expect(geste('Barbell Curl', 'BARRE')).toBe('curlBarre');
  });

  it("montre l'agrès propre à l'exercice plutôt que celui de sa famille", () => {
    expect(demontrer('Trap Bar Deadlift', 'BARRE')?.charge).toBe('hexagonale');
    expect(demontrer('T-Bar Row with Handle', 'BARRE')?.charge).toBe('landmine');
    expect(demontrer('Ring Dips', 'ANNEAUX')?.charge).toBe('anneaux');
    expect(demontrer('Front Plate Raise', 'DISQUE')?.charge).toBe('disque');
  });

  it('donne à chaque variante du catalogue le geste qui lui est propre', () => {
    const geste = (nomEn: string, equipement: string) => demontrer(nomEn, equipement);

    expect(geste('Calf-Machine Shoulder Shrug', 'MACHINE')?.geste).toBe('shrugMachine');
    expect(geste('Barbell Hack Squat', 'BARRE')?.geste).toBe('hackSquatBarre');
    expect(geste('Archer Push-Up', 'POIDS_DU_CORPS')?.geste).toBe('pompeArcher');
    expect(geste('Sissy Squat', 'MACHINE')?.geste).toBe('squatSissyMachine');
  });

  it("laisse les photos à une variante inconnue plutôt que d'en montrer une voisine", () => {
    expect(demontrer('One-Arm Bosu Push-Up', 'POIDS_DU_CORPS')).toBeNull();
    expect(demontrer('Behind the Back Zottman Curl', 'HALTERES')).toBeNull();
    expect(demontrer('Barbell Jefferson Squat with Chains', 'BARRE')).toBeNull();
  });

  it('garde la barre sur ses rails à la Smith machine', () => {
    expect(demontrer('Smith Machine Bench Press', 'MACHINE')).toEqual({
      geste: 'developpeCoucheGuide',
      charge: 'guidee',
    });
    expect(demontrer('Smith Machine Squat', 'MACHINE')).toEqual({
      geste: 'squat',
      charge: 'guidee',
    });
    expect(demontrer('Smith Machine Hang Power Clean', 'MACHINE')).toEqual({
      geste: 'epauleSmith',
      charge: 'guidee',
    });
  });

  it('montre une machine, jamais une barre libre, pour un exercice sur machine', () => {
    expect(demontrer('Leverage Incline Chest Press', 'MACHINE')).toEqual({
      geste: 'developpeMachineIncline',
      charge: 'levier',
    });
    const surMachine = catalogue.filter(
      ({ nomEn, typeEquipement }) =>
        typeEquipement === 'MACHINE' || /\b(smith|leverage|lever|machine)\b/i.test(nomEn),
    );
    const enBarreLibre = surMachine.filter((exercice) => {
      const { geste, charge } = demonstrationDe(exercice)!;
      return charge === 'barre' || (charge === 'levier' && !MOUVEMENTS[geste].pivot);
    });

    expect(surMachine.length).toBeGreaterThan(50);
    expect(enBarreLibre.map(({ nomEn }) => nomEn)).toEqual([]);
  });

  it('montre chaque machine de dos avec son propre trajet', () => {
    const geste = (nomEn: string) => demontrer(nomEn, 'MACHINE', 'TIRAGE');

    expect(geste('Iso-Lateral Front Lat Pulldown')?.geste).toBe('tirageMachineDevant');
    expect(geste('Machine Lat Pulldown')?.geste).toBe('tirageMachine');
    expect(geste('Lever Lateral Wide Pulldown')?.geste).toBe('tirageMachineLarge');
    expect(geste('Machine Vertical Traction')?.geste).toBe('tirageMachineAdosse');
    expect(geste('Iso-Lateral Low Row')?.geste).toBe('rowingBasMachine');
    expect(geste('Leverage High Row')?.geste).toBe('rowingHautMachine');
    expect(geste('Iso-Lateral D.Y. Row')?.geste).toBe('rowingYatesMachine');
    expect(geste('Machine Wide-Grip Row')).toEqual({
      geste: 'rowingLargeMachine',
      charge: 'levier',
    });
  });

  it('montre chaque machine hors dos avec son propre trajet', () => {
    const geste = (nomEn: string) => demontrer(nomEn, 'MACHINE')?.geste;

    expect(geste('Machine Kneeling Leg Curl')).toBe('legCurlAGenoux');
    expect(geste('Machine Standing Hip Thrust')).toBe('hipThrustDebout');
    expect(geste('Machine Standing Hip Abduction')).toBe('abductionMachineDebout');
    expect(geste('Vertical Leg Press')).toBe('presseVerticale');
    expect(geste('Machine Tibialis Raise')).toBe('releveDesPointesMachine');
    expect(geste('V-Squat')).toBe('squatEnV');
    expect(geste('Machine Assisted Dip')).toBe('dipsAssistes');
    expect(geste('Single-Arm Machine Chest Press')).toBe('developpeMachineUnBras');
    expect(geste('Single-Arm Machine Shoulder Press')).toBe('developpeAssisMachineUnBras');
    expect(geste('Wide-Grip Leverage Chest Press')).toBe('developpeIsoLateralLarge');
    expect(geste('Super Incline Leverage Press')).toBe('developpeMachineTresIncline');
    expect(demontrer('Viking Press', 'MACHINE')).toEqual({
      geste: 'vikingPress',
      charge: 'levier',
    });
  });

  it("ne montre pas un geste avec un matériel qu'il ne connaît pas", () => {
    expect(demontrer('Plank', 'SANGLES')).toBeNull();
  });

  it('ne démontre ni étirement ni mobilité', () => {
    expect(demontrer('Superman', 'POIDS_DU_CORPS', 'ETIREMENT')).toBeNull();
  });
});
