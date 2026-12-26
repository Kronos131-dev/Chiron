import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MeilleureSerie, PassagePrecedent } from '../service/chiron-api';
import { ExerciceForm, makeEmptyExercice } from './exercise-forms';
import { avecLaDerniereCharge, avecLesChargesDIci, passageEnSalle } from './passage-en-salle';

const BASIC = 1;
const BUREAU = 2;

function passage(quand: string, poids: number, salleId: number | null): PassagePrecedent {
  return {
    quand,
    salleId,
    chargeMax: poids,
    meilleur1Rm: poids,
    exercice: { series: [{ poids, reps: 8 }] },
  } as unknown as PassagePrecedent;
}

function serie(quand: string, poids: number, salleId: number | null): MeilleureSerie {
  return { quand, poids, reps: 8, charges: 1, unilateral: false, salleId };
}

const chezBasic = passage('2026-12-20T18:00:00', 70, BASIC);
const auBureau = passage('2026-09-20T18:00:00', 45, BUREAU);
const mieux = serie('2026-12-15T18:00:00', 80, BASIC);
const machine: PassagePrecedent = { ...chezBasic, parSalle: [chezBasic, auBureau], mieux };

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-26T12:00:00'), toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('passageEnSalle', () => {
  it('rend la dernière fois dans la salle, même plus ancienne, et le mieux de toutes', () => {
    const vu = passageEnSalle(machine, BUREAU);

    expect(vu.affiche).toBe(auBureau);
    expect(vu.comparable).toBe(auBureau);
    expect(vu.ailleurs).toBe(false);
    expect(vu.derniereSeanceAilleurs).toBe(true);
    expect(vu.mieux).toBe(mieux);
    expect(passageEnSalle(machine, BASIC).derniereSeanceAilleurs).toBe(false);
  });

  it('part de la charge récente d’ailleurs quand la dernière fois ici est trop vieille', () => {
    const recent = passage('2026-12-10T18:00:00', 50, BUREAU);

    expect(passageEnSalle(machine, BUREAU).depart).toBe(machine);
    expect(passageEnSalle({ ...machine, parSalle: [recent] }, BUREAU).depart).toBe(recent);
    expect(passageEnSalle(machine, BASIC).depart).toBe(chezBasic);
  });

  it('montre une autre salle sans rien en conclure quand la machine est nouvelle ici', () => {
    const vu = passageEnSalle(machine, 3);

    expect(vu.affiche).toBe(machine);
    expect(vu.comparable).toBeNull();
    expect(vu.ailleurs).toBe(true);
  });

  it('ne répète pas le mieux quand il est déjà la série affichée', () => {
    const memeSerie = { ...machine, mieux: serie(chezBasic.quand, 70, BASIC) };

    expect(passageEnSalle(memeSerie, BASIC).mieux).toBeNull();
    expect(passageEnSalle(memeSerie, BUREAU).mieux).not.toBeNull();
  });

  it('ignore les salles pour une barre, sans salle choisie ou face à un ancien serveur', () => {
    const barre = { ...chezBasic, parSalle: null, mieux: null };
    const ancien = passage('2026-12-20T18:00:00', 70, null);

    [passageEnSalle(barre, BUREAU), passageEnSalle(ancien, BUREAU)].forEach((vu) => {
      expect(vu.comparable).toBe(vu.affiche);
      expect(vu.ailleurs).toBe(false);
    });
    expect(passageEnSalle(machine, null)).toMatchObject({ comparable: machine, mieux: null });
    expect(passageEnSalle(null, BASIC).affiche).toBeNull();
  });
});

describe('avecLesChargesDIci', () => {
  function prevu(charges: number[], faite = false): ExerciceForm {
    return {
      ...makeEmptyExercice('Presse à cuisses', 412),
      charges: 1,
      series: charges.map((poids, id) => ({ id, poids, reps: 10, faite, degressifs: [] })),
    } as unknown as ExerciceForm;
  }
  const charges = ({ series }: ExerciceForm) => series.map(({ poids }) => poids);

  const auBureauHier = passage('2026-12-25T18:00:00', 45, BUREAU);
  const alternees: PassagePrecedent = { ...auBureauHier, parSalle: [auBureauHier, chezBasic] };

  it('remplace la charge laissée par une autre salle, dans les deux sens', () => {
    expect(charges(avecLesChargesDIci(prevu([70, 70]), alternees, BUREAU))).toEqual([45, 45]);
    expect(charges(avecLesChargesDIci(prevu([45, 45]), alternees, BASIC))).toEqual([70, 70]);
  });

  it('garde la charge de la salle habituelle quand la dernière fois ici date de trois mois', () => {
    const prevue = prevu([70, 70]);

    expect(avecLesChargesDIci(prevue, machine, BUREAU)).toBe(prevue);
  });

  it('laisse la charge écrite par l’athlète, une série faite ou une salle inconnue', () => {
    const ecrite = prevu([60, 60]);
    const commencee = prevu([70, 70], true);
    const nouvelle = prevu([70, 70]);

    expect(avecLesChargesDIci(ecrite, alternees, BUREAU)).toBe(ecrite);
    expect(avecLesChargesDIci(commencee, alternees, BUREAU)).toBe(commencee);
    expect(avecLesChargesDIci(nouvelle, machine, 3)).toBe(nouvelle);
    expect(avecLesChargesDIci(nouvelle, machine, null)).toBe(nouvelle);
  });
});

describe('avecLaDerniereCharge', () => {
  const prevu = (poids: number, reste: Partial<ExerciceForm> = {}): ExerciceForm => {
    const vide = makeEmptyExercice('Tirage');
    const series = [0, 1].map((id) => ({ ...makeEmptyExercice('').series[0], id, poids, reps: 8 }));
    return { ...vide, series, ...reste } as ExerciceForm;
  };
  const charges = ({ series }: ExerciceForm) => series.map(({ poids }) => poids);

  it('remplit une charge laissée vide, avec ou sans salle', () => {
    expect(charges(avecLaDerniereCharge(prevu(0), machine, BASIC))).toEqual([70, 70]);
    expect(charges(avecLaDerniereCharge(prevu(0), chezBasic, null))).toEqual([70, 70]);
  });

  it('laisse une charge choisie, et un exercice qui se fait sans charge', () => {
    const choisie = prevu(50);
    const auPoidsDuCorps = prevu(0, { charges: 0 });

    expect(avecLaDerniereCharge(choisie, machine, BASIC)).toBe(choisie);
    expect(avecLaDerniereCharge(auPoidsDuCorps, machine, BASIC)).toBe(auPoidsDuCorps);
  });
});
