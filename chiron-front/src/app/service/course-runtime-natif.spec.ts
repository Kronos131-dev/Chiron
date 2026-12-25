import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironCoursePlugin } from './chiron-course.plugin';
import { RuntimeNatif } from './course-runtime-natif';

const DEBUT_SEANCE = '2026-12-25T10:00:00';
const PENDANT = new Date('2026-12-25T10:20:00').getTime();
const LA_VEILLE = new Date('2026-12-24T18:00:00').getTime();

const point = (t: number) => ({ lat: 48, lon: 2, t, alt: null });

describe('RuntimeNatif', () => {
  const service = {
    addListener: () => Promise.resolve({ remove: () => Promise.resolve() }),
    etat: vi.fn(),
    points: vi.fn(),
    oublier: vi.fn().mockResolvedValue(undefined),
  };
  let runtime: RuntimeNatif;

  beforeEach(() => {
    service.oublier.mockClear();
    runtime = new RuntimeNatif(service as unknown as ChironCoursePlugin);
  });

  function laisserUneArchive(quand: number): void {
    service.etat.mockResolvedValue({
      demarree: false,
      terminee: true,
      distanceM: 5200,
      dureeMs: 1_500_000,
    });
    service.points.mockResolvedValue({ points: [point(quand - 60_000), point(quand)] });
  }

  it('retrouve la course coupée par Android, avec sa distance et ses points', async () => {
    laisserUneArchive(PENDANT);

    expect(await runtime.reprendreCourseEnCours(DEBUT_SEANCE)).toBe(false);

    expect(runtime.etat()).toBe('termine');
    expect(runtime.distanceM()).toBe(5200);
    expect(runtime.points()).toHaveLength(2);
    expect(service.oublier).toHaveBeenCalledOnce();
  });

  it("ne rattache pas à la séance la course d'une séance passée", async () => {
    laisserUneArchive(LA_VEILLE);

    await runtime.reprendreCourseEnCours(DEBUT_SEANCE);

    expect(runtime.etat()).toBe('pret');
    expect(runtime.distanceM()).toBe(0);
    expect(runtime.points()).toEqual([]);
  });

  it('retombe sur la course que le service mesure encore', async () => {
    service.etat.mockResolvedValue({
      demarree: true,
      enPause: false,
      distanceM: 800,
      dureeMs: 240_000,
    });
    service.points.mockResolvedValue({ points: [point(PENDANT)] });

    expect(await runtime.reprendreCourseEnCours(DEBUT_SEANCE)).toBe(true);

    expect(runtime.etat()).toBe('enCours');
    expect(service.oublier).not.toHaveBeenCalled();
  });
});
