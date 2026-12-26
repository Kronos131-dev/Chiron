import { describe, expect, it } from 'vitest';
import { Deroule } from './deroule';
import { Cle } from './geste';
import { Pose } from './pose';

const pose = (haut: number): Pose => ({ bassin: [0, haut, 0], bras: {}, jambe: {} });
const geste = (...cles: Cle[]) => new Deroule({ cles });

describe("le déroulé d'un geste", () => {
  const squat = geste(
    { pose: pose(1), duree: 1, pause: 0.5, effort: 'concentrique' },
    { pose: pose(0.5), duree: 2, pause: 0.25, effort: 'excentrique' },
  );

  it('compte les temps dans leur ordre, sans les pauses', () => {
    expect(squat.duree).toBeCloseTo(3.75);
    expect(squat.etapes.map(({ effort, duree }) => [effort, duree])).toEqual([
      ['excentrique', 2],
      ['concentrique', 1],
    ]);
  });

  it('garde le temps précédent à l’écran pendant une pause', () => {
    expect(squat.momentA(1)).toMatchObject({ etape: 0, enPause: false });
    expect(squat.momentA(2.6)).toMatchObject({ etape: 0, enPause: true });
    expect(squat.momentA(3)).toMatchObject({ etape: 1, enPause: false });
  });

  it("reprend au début d'un temps, pause passée", () => {
    expect(squat.debutDe(0)).toBeCloseTo(0.5);
    expect(squat.debutDe(1)).toBeCloseTo(2.75);
  });

  it('descend sans à-coup et repasse par les mêmes poses à chaque tour', () => {
    const hauteurs = Array.from({ length: 20 }, (_, i) => squat.poseA(0.5 + i / 10).bassin[1]);
    hauteurs.slice(1).forEach((haut, i) => expect(haut).toBeLessThanOrEqual(hauteurs[i]));
    expect(squat.poseA(1.2).bassin[1]).toBeCloseTo(squat.poseA(1.2 + squat.duree).bassin[1]);
  });

  it('réunit sous un seul temps les clés marquées comme sa suite', () => {
    const tirage = geste(
      { pose: pose(0), duree: 1, effort: 'passage' },
      { pose: pose(0.5), duree: 1, effort: 'concentrique' },
      { pose: pose(1), duree: 0.5, effort: 'explosif', suite: true },
    );
    expect(tirage.etapes.map(({ effort }) => effort)).toEqual(['explosif', 'passage']);
    expect(tirage.etapes[0].duree).toBeCloseTo(1.5);
  });

  it('dit quelle répétition est en cours, et se tait entre deux mouvements', () => {
    const compte = { mouvement: 'squat', repetition: 2, total: 15 } as const;
    const ronde = geste(
      { pose: pose(1), duree: 1, effort: 'passage' },
      { pose: pose(0.5), duree: 1, effort: 'excentrique', compte },
    );
    const [descente, passage] = [ronde.debutDe(0), ronde.debutDe(1)];

    expect(ronde.momentA(descente + 0.5).compte).toEqual(compte);
    expect(ronde.momentA(passage + 0.5).compte).toBeNull();
  });

  it('garde les muscles du mouvement allumés pendant sa pause', () => {
    const travail = { QUADRICEPS: 1 };
    const ronde = geste(
      { pose: pose(1), duree: 1, effort: 'passage' },
      { pose: pose(0.5), duree: 1, pause: 0.5, effort: 'excentrique', travail },
    );
    const finDeLaDescente = ronde.debutDe(0) + 1;

    expect(ronde.momentA(finDeLaDescente + 0.2)).toMatchObject({ enPause: true, travail });
    expect(ronde.momentA(ronde.debutDe(1) + 0.5).travail).toBeNull();
  });

  it('laisse la pesanteur régler le vol, sans planer au sommet', () => {
    const cles = (balistique: boolean): Cle[] => [
      { pose: pose(0), duree: 1, effort: 'passage' },
      { pose: pose(1), duree: 1, effort: 'explosif', balistique },
    ];
    const enVol = geste(...cles(true));
    const depart = enVol.debutDe(0);
    const avancee = (part: number) => enVol.poseA(depart + part).bassin[1];

    expect(avancee(0.5)).toBeCloseTo(0.5, 1);
    expect(avancee(0.6) - avancee(0.5)).toBeCloseTo(avancee(0.5) - avancee(0.4), 2);
    expect(geste(...cles(false)).poseA(depart + 0.5).bassin[1]).not.toBeCloseTo(0.5, 1);
  });

  it('change de lieu dans le noir, sans montrer le trajet du retour', () => {
    const sprint = geste(
      { pose: pose(0), duree: 1, effort: 'passage', coupe: true },
      { pose: pose(1), duree: 1, effort: 'explosif' },
    );
    const coupe = 1;

    expect(sprint.poseA(coupe + 0.49).bassin[1]).toBe(1);
    expect(sprint.poseA(coupe + 0.51).bassin[1]).toBe(0);
    expect(sprint.momentA(coupe + 0.5).voile).toBeCloseTo(1);
    expect(sprint.momentA(coupe + 0.01).voile).toBeLessThan(0.05);
    expect(sprint.momentA(0.5).voile).toBe(0);
  });
});
