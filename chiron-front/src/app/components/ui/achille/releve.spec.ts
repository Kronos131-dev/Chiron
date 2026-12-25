import { beforeAll, describe, expect, it, vi } from 'vitest';
import { redresser, relever } from './releve';

class ImageDEssai {
  readonly data: Uint8ClampedArray;
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8ClampedArray(width * height * 4);
  }
}

const BAS = [
  [10, 20, 30, 255],
  [64, 32, 0, 128],
];
const HAUT = [
  [0, 0, 0, 0],
  [200, 100, 50, 255],
];

function carte(etats: number[]) {
  return {
    PIXEL_PACK_BUFFER: 1,
    TIMEOUT_EXPIRED: 2,
    WAIT_FAILED: 3,
    CONDITION_SATISFIED: 4,
    createBuffer: vi.fn(() => ({})),
    deleteBuffer: vi.fn(),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    readPixels: vi.fn(),
    fenceSync: vi.fn(() => ({})),
    flush: vi.fn(),
    deleteSync: vi.fn(),
    clientWaitSync: vi.fn(() => etats.shift()),
    getBufferSubData: vi.fn((_: number, __: number, pixels: Uint8Array) =>
      pixels.set([...BAS, ...HAUT].flat()),
    ),
  };
}

describe('le relevé d’une photo', () => {
  beforeAll(() => vi.stubGlobal('ImageData', ImageDEssai));

  it('remet l’image à l’endroit et rend leur couleur aux points à demi transparents', () => {
    const image = redresser(Uint8Array.from([...BAS, ...HAUT].flat()), 2);

    expect([...image.data]).toEqual([
      ...[0, 0, 0, 0],
      ...[200, 100, 50, 255],
      ...[10, 20, 30, 255],
      ...[128, 64, 0, 128],
    ]);
  });

  it('ne lit les pixels qu’une fois la carte graphique prête', async () => {
    const gl = carte([2, 2, 4]);

    await relever(gl as unknown as WebGL2RenderingContext, 2);

    expect(gl.clientWaitSync).toHaveBeenCalledTimes(3);
    expect(gl.getBufferSubData).toHaveBeenCalledOnce();
    expect(gl.deleteBuffer).toHaveBeenCalledOnce();
  });

  it('renonce et rend la mémoire quand la carte graphique est perdue', async () => {
    const gl = carte([3]);

    await expect(relever(gl as unknown as WebGL2RenderingContext, 2)).rejects.toThrow();

    expect(gl.getBufferSubData).not.toHaveBeenCalled();
    expect(gl.deleteBuffer).toHaveBeenCalledOnce();
  });
});
