import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Manette } from './manette';
import type { Orbite } from './orbite';

describe('Manette', () => {
  const orbite = {
    tourner: vi.fn(),
    lancer: vi.fn(),
    zoomer: vi.fn(),
    deplacer: vi.fn(),
    regarderDepuis: vi.fn(),
  };
  let manette: Manette;

  beforeEach(() => {
    Object.values(orbite).forEach((espion) => espion.mockReset());
    const toile = document.createElement('canvas');
    toile.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
    manette = new Manette(toile, () => orbite as unknown as Orbite, vi.fn());
  });

  const doigt = (pointerId: number, clientX: number, clientY: number, timeStamp = 0) =>
    ({ pointerId, clientX, clientY, timeStamp }) as PointerEvent;

  it('fait tourner la caméra d’un doigt, dans les deux sens', () => {
    manette.poser(doigt(1, 200, 200));
    manette.glisser(doigt(1, 150, 240, 16));

    const [azimut, elevation] = orbite.tourner.mock.calls[0];
    expect(azimut).toBeGreaterThan(0);
    expect(elevation).toBeGreaterThan(0);
  });

  it('lance la caméra quand le doigt part en mouvement, pas quand il s’est posé', () => {
    manette.poser(doigt(1, 200, 200));
    manette.glisser(doigt(1, 160, 200, 20));
    manette.glisser(doigt(1, 120, 200, 40));
    manette.lever(doigt(1, 120, 200, 45));
    expect(orbite.lancer).toHaveBeenCalledOnce();

    manette.poser(doigt(1, 200, 200, 100));
    manette.glisser(doigt(1, 120, 200, 140));
    manette.lever(doigt(1, 120, 200, 600));
    expect(orbite.lancer).toHaveBeenCalledOnce();
  });

  it('rapproche quand deux doigts s’écartent, autour de leur milieu', () => {
    manette.poser(doigt(1, 100, 100));
    manette.poser(doigt(2, 200, 100));
    manette.glisser(doigt(2, 300, 100, 16));

    const [facteur, x, y] = orbite.zoomer.mock.calls[0];
    expect(facteur).toBeCloseTo(2);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0.5);
    expect(orbite.tourner).not.toHaveBeenCalled();
  });

  it('revient à la vue conseillée sur un double toucher', () => {
    manette.poser(doigt(1, 200, 200, 0));
    manette.lever(doigt(1, 201, 200, 60));
    expect(orbite.regarderDepuis).not.toHaveBeenCalled();

    manette.poser(doigt(1, 200, 200, 180));
    manette.lever(doigt(1, 200, 200, 240));
    expect(orbite.regarderDepuis).toHaveBeenCalledWith('conseillee');
  });

  it('se conduit aussi au clavier', () => {
    const evenement = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
    manette.taper(evenement);

    expect(orbite.tourner).toHaveBeenCalled();
    expect(evenement.defaultPrevented).toBe(true);
  });
});
