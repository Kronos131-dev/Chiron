import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { animerLesParticules } from './particules';

const UNE_SECONDE = 1000;

describe('animerLesParticules', () => {
  const effacer = vi.fn();
  let alEcran: (visible: boolean) => void = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
    effacer.mockReset();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        disconnect = vi.fn();
        observe = vi.fn();
        constructor(prevenir: (entrees: { isIntersecting: boolean }[]) => void) {
          alEcran = (visible) => prevenir([{ isIntersecting: visible }]);
        }
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function toile(): HTMLCanvasElement {
    const pinceau = {
      setTransform: vi.fn(),
      clearRect: effacer,
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    };
    return {
      clientWidth: 100,
      clientHeight: 100,
      getContext: () => pinceau,
    } as unknown as HTMLCanvasElement;
  }

  async function imagesPendant(secondes: number): Promise<number> {
    effacer.mockClear();
    await vi.advanceTimersByTimeAsync(secondes * UNE_SECONDE);
    return effacer.mock.calls.length;
  }

  it('s’anime à l’arrivée, puis se fige sans plus rien dessiner', async () => {
    const arreter = animerLesParticules(toile(), 'braises');
    alEcran(true);

    expect(await imagesPendant(5)).toBeGreaterThan(50);
    await imagesPendant(5);
    expect(await imagesPendant(10)).toBe(0);
    arreter();
  });

  it('reprend quand le décor revient à l’écran', async () => {
    const arreter = animerLesParticules(toile(), 'or');
    alEcran(true);
    await imagesPendant(10);

    alEcran(false);
    alEcran(true);

    expect(await imagesPendant(3)).toBeGreaterThan(30);
    arreter();
  });
});
