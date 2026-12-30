import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StatueAffichee } from '../../../service/statue-affichee';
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
    localStorage.clear();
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

  async function monter(): Promise<void> {
    fixture = TestBed.createComponent(Statue);
    fixture.componentRef.setInput('chaleurs', { PECTORAUX: 1 });
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    await recevoirLePortrait();
  }

  async function recevoirLePortrait(): Promise<string> {
    const [, portrait] = fixture.nativeElement.querySelectorAll('img');
    portrait.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(ALLUMAGE_MS);
    return portrait.getAttribute('src');
  }

  async function dessinsPendant(ms: number): Promise<number> {
    forge.peindre.mockClear();
    await vi.advanceTimersByTimeAsync(ms);
    return forge.peindre.mock.calls.length;
  }

  it('chauffe une fois, puis ne dessine plus rien, même quand on touche l’écran', async () => {
    await monter();
    expect(await dessinsPendant(5 * UNE_SECONDE)).toBeGreaterThan(20);
    expect(forge.chauffer.mock.calls.at(-1)![0]).toContainEqual({ chaleur: 1, montee: 1 });

    window.dispatchEvent(new Event('pointerdown'));

    expect(await dessinsPendant(10 * UNE_SECONDE)).toBe(0);
  });

  it('refait portrait et chauffe avec la statue que l’athlète vient de choisir', async () => {
    await monter();

    TestBed.inject(StatueAffichee).montrer('atalante');
    fixture.detectChanges();
    const portrait = await recevoirLePortrait();

    expect(portrait).toBe('/images/statue-atalante/buste.webp');
    expect(forge.eteindre).toHaveBeenCalledOnce();
    expect(Forge.allumer).toHaveBeenLastCalledWith(expect.anything(), 'atalante', 'buste');
  });

  it('suspend sa chauffe hors de l’écran et la termine à son retour', async () => {
    await monter();
    alEcran(false);
    expect(await dessinsPendant(5 * UNE_SECONDE)).toBe(0);

    alEcran(true);

    expect(await dessinsPendant(5 * UNE_SECONDE)).toBeGreaterThan(0);
    expect(await dessinsPendant(5 * UNE_SECONDE)).toBe(0);
  });
});
