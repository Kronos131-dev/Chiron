import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EcranAllumeService } from './ecran-allume.service';

describe('EcranAllumeService', () => {
  const verrou = { released: false, release: vi.fn(() => Promise.resolve()) };
  const request = vi.fn(() => Promise.resolve(verrou));

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  });
  afterEach(() => Reflect.deleteProperty(navigator, 'wakeLock'));

  it("garde l'écran allumé tant que la séance le demande", async () => {
    const lacher = new EcranAllumeService().tenir();
    await Promise.resolve();
    expect(request).toHaveBeenCalledWith('screen');

    lacher();
    expect(verrou.release).toHaveBeenCalledOnce();
  });

  it('respecte le réglage, et le retient', () => {
    new EcranAllumeService().regler(false);

    const service = new EcranAllumeService();
    service.tenir();

    expect(service.voulu()).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});
