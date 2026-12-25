import { describe, expect, it, vi } from 'vitest';
import { differer, reunir } from './differe';
import type { Geste } from './geste';

const geste = (azimut: number): Geste => ({ azimut, cles: [] });

describe('les gestes différés', () => {
  it('ne calcule un geste que lorsqu’on le demande', () => {
    const [squat, pompe] = [vi.fn(() => geste(10)), vi.fn(() => geste(20))];
    const carnet = differer({ squat, pompe });

    expect(Object.keys(carnet)).toEqual(['squat', 'pompe']);
    expect(squat).not.toHaveBeenCalled();
    expect(carnet.squat.azimut).toBe(10);
    expect(pompe).not.toHaveBeenCalled();
  });

  it('ne calcule un geste qu’une fois, même lu depuis une réunion', () => {
    const squat = vi.fn(() => geste(10));
    const carnet = differer({ squat });
    const reunis = reunir(carnet, differer({ pompe: () => geste(20) }));

    expect(squat).not.toHaveBeenCalled();
    expect(reunis.squat).toBe(carnet.squat);
    expect(reunis.squat).toBe(reunis.squat);
    expect(squat).toHaveBeenCalledOnce();
  });

  it('retient le dernier carnet quand deux portent le même geste', () => {
    const reunis = reunir(
      differer({ pompe: () => geste(1), squat: () => geste(3) }),
      differer({ pompe: () => geste(2) }),
    );

    expect(reunis.pompe.azimut).toBe(2);
    expect(reunis.squat.azimut).toBe(3);
  });
});
