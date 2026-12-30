import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { garderLEcranAllume } from './ecran-allume';

describe('garderLEcranAllume', () => {
  const rendre = vi.fn().mockResolvedValue(undefined);
  const demander = vi.fn();

  beforeEach(() => {
    rendre.mockClear();
    demander.mockReset().mockResolvedValue({ release: rendre });
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request: demander },
      configurable: true,
    });
  });

  afterEach(() => Reflect.deleteProperty(navigator, 'wakeLock'));

  it('reprend l écran quand la page revient devant, jusqu à ce qu on le rende', async () => {
    const rendreLEcran = garderLEcranAllume();
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    expect(demander).toHaveBeenCalledTimes(2);

    rendreLEcran();
    document.dispatchEvent(new Event('visibilitychange'));

    expect(rendre).toHaveBeenCalled();
    expect(demander).toHaveBeenCalledTimes(2);
  });

  it('rend un écran obtenu trop tard', async () => {
    garderLEcranAllume()();

    await vi.waitFor(() => expect(rendre).toHaveBeenCalledTimes(1));
  });

  it('ne casse rien sur un navigateur qui ne sait pas le faire', () => {
    Reflect.deleteProperty(navigator, 'wakeLock');

    expect(() => garderLEcranAllume()()).not.toThrow();
  });
});
