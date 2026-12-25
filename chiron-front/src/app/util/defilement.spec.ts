import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function charger(finAnnoncee: boolean) {
  vi.resetModules();
  if (finAnnoncee)
    Object.defineProperty(window, 'onscrollend', { configurable: true, value: null });
  else Reflect.deleteProperty(window, 'onscrollend');
  return import('./defilement');
}

const defiler = () => window.dispatchEvent(new Event('scroll'));
const finir = () => window.dispatchEvent(new Event('scrollend'));

describe('le défilement', () => {
  beforeEach(() => vi.useFakeTimers({ now: 10_000 }));
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'onscrollend');
  });

  it('dure tant que sa fin n’est pas annoncée, même si les images s’espacent', async () => {
    const { enDefilement } = await charger(true);
    expect(enDefilement()).toBe(false);

    defiler();
    vi.advanceTimersByTime(400);
    expect(enDefilement()).toBe(true);

    finir();
    vi.advanceTimersByTime(150);
    expect(enDefilement()).toBe(false);
  });

  it('s’oublie quand la fin n’arrive jamais', async () => {
    const { enDefilement } = await charger(true);

    defiler();
    vi.advanceTimersByTime(1001);

    expect(enDefilement()).toBe(false);
  });

  it('se fie au silence quand le navigateur n’annonce pas la fin', async () => {
    const { enDefilement } = await charger(false);

    defiler();
    expect(enDefilement()).toBe(true);
    vi.advanceTimersByTime(150);

    expect(enDefilement()).toBe(false);
  });

  it('fait patienter le travail lourd jusqu’à l’arrêt', async () => {
    const { horsDefilement } = await charger(true);
    const travail = vi.fn();

    defiler();
    void horsDefilement().then(travail);
    await vi.advanceTimersByTimeAsync(300);
    expect(travail).not.toHaveBeenCalled();

    finir();
    await vi.advanceTimersByTimeAsync(300);
    expect(travail).toHaveBeenCalledOnce();
  });
});
