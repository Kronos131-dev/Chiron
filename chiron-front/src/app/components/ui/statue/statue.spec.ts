import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Forge } from './forge';
import { Statue } from './statue';

const ALLUMAGE_MS = 1000;
const UNE_SECONDE = 1000;

let alEcran: (visible: boolean) => void = () => {};

class GuetteurFactice {
  disconnect = vi.fn();
  constructor(private readonly prevenir: (entrees: { isIntersecting: boolean }[]) => void) {}
  observe(): void {
    alEcran = (visible) => this.prevenir([{ isIntersecting: visible }]);
    alEcran(true);
  }
}

describe('Statue', () => {
  let fixture: ComponentFixture<Statue>;
  const forge = { chauffer: vi.fn(), peindre: vi.fn(), eteindre: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', GuetteurFactice);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    Object.values(forge).forEach((espion) => espion.mockReset());
    vi.spyOn(Forge, 'allumer').mockResolvedValue(forge as unknown as Forge);
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(vivante: boolean): Promise<void> {
    fixture = TestBed.createComponent(Statue);
    fixture.componentRef.setInput('vivante', vivante);
    fixture.componentRef.setInput('chaleurs', { PECTORAUX: 1 });
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const [, bronze] = fixture.nativeElement.querySelectorAll('img');
    bronze.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(ALLUMAGE_MS);
  }

  async function dessinsPendant(ms: number): Promise<number> {
    forge.peindre.mockClear();
    await vi.advanceTimersByTimeAsync(ms);
    return forge.peindre.mock.calls.length;
  }

  const vivacite = () => forge.peindre.mock.calls.at(-1)![1] as number;

  it('s’endort en douceur, puis ne dessine plus rien', async () => {
    await monter(true);
    expect(await dessinsPendant(5 * UNE_SECONDE)).toBeGreaterThan(100);
    expect(vivacite()).toBe(1);

    await dessinsPendant(5 * UNE_SECONDE);
    expect(vivacite()).toBe(0);
    expect(await dessinsPendant(10 * UNE_SECONDE)).toBe(0);
  });

  it('se réveille au toucher et au retour à l’écran', async () => {
    await monter(true);
    await dessinsPendant(12 * UNE_SECONDE);

    window.dispatchEvent(new Event('pointerdown'));
    expect(await dessinsPendant(2 * UNE_SECONDE)).toBeGreaterThan(30);
    expect(vivacite()).toBe(1);

    await dessinsPendant(12 * UNE_SECONDE);
    alEcran(false);
    window.dispatchEvent(new Event('pointerdown'));
    expect(await dessinsPendant(UNE_SECONDE)).toBe(0);
    alEcran(true);
    expect(await dessinsPendant(UNE_SECONDE)).toBeGreaterThan(20);
  });

  it('reste figée une fois chauffée quand elle n’est pas vivante', async () => {
    await monter(false);
    await dessinsPendant(5 * UNE_SECONDE);

    window.dispatchEvent(new Event('pointerdown'));

    expect(await dessinsPendant(5 * UNE_SECONDE)).toBe(0);
  });
});
