import { beforeEach, describe, expect, it } from 'vitest';
import { RangVuService } from './rang-vu.service';

describe('RangVuService', () => {
  const service = new RangVuService();

  beforeEach(() =>
    ['danae', 'icare'].forEach((nom) => localStorage.removeItem(`chiron_rang_vu:${nom}`)),
  );

  it('fête une montée une seule fois', () => {
    expect(service.vientDeMonter('danae', 2)).toBe(false);
    expect(service.vientDeMonter('danae', 3)).toBe(true);
    expect(service.vientDeMonter('danae', 3)).toBe(false);
  });

  it('ne fête ni une première visite, ni une descente, ni un autre compte', () => {
    service.vientDeMonter('danae', 5);
    expect(service.vientDeMonter('danae', 4)).toBe(false);
    expect(service.vientDeMonter('icare', 6)).toBe(false);
  });
});
