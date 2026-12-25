import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Atelier } from '../atelier';
import { Locataire, Plateau } from '../plateau';
import { SceneAchille } from './scene';

const UNE_IMAGE_MS = 17;

class GuetteurFactice {
  observe = vi.fn();
  disconnect = vi.fn();
}

function atelierFactice(compiler: () => Promise<void>) {
  return {
    vitesse: 1,
    ecoule: 0,
    etapes: [],
    moment: null,
    duree: 1,
    aUneTrajectoire: false,
    orbite: { enMouvement: false, suivre: vi.fn() },
    jouer: vi.fn(),
    compiler: vi.fn(compiler),
    lester: vi.fn(),
    montrerLaTrajectoire: vi.fn(),
    chauffer: vi.fn(),
    ajuster: vi.fn(),
    tenirLaCadence: vi.fn(),
    finApres: () => Infinity,
    avancer: vi.fn(),
    animerLeDecor: vi.fn(),
    peindre: vi.fn(),
  };
}

describe('SceneAchille', () => {
  let fixture: ComponentFixture<SceneAchille>;
  let atelier: ReturnType<typeof atelierFactice>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', GuetteurFactice);
    vi.stubGlobal('ResizeObserver', GuetteurFactice);
  });

  afterEach(() => {
    vi.advanceTimersByTime(2000);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function monter(compiler: () => Promise<void> = () => Promise.resolve()): Promise<void> {
    atelier = atelierFactice(compiler);
    const plateau = {
      louer: (locataire: Locataire) => {
        locataire.recevoir(atelier as unknown as Atelier);
        return Promise.resolve();
      },
      rendre: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [SceneAchille],
      providers: [{ provide: Plateau, useValue: plateau }],
    });
    fixture = TestBed.createComponent(SceneAchille);
    fixture.componentRef.setInput('geste', 'squat');
    fixture.componentRef.setInput('charge', 'barre');
    fixture.componentRef.setInput('libelle', 'Squat');
    fixture.detectChanges();
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
  }

  const laisserPasser = (images: number) => vi.advanceTimersByTimeAsync(images * UNE_IMAGE_MS);

  it('attend que les matières soient prêtes avant la première image', async () => {
    let finir = () => {};
    await monter(() => new Promise<void>((suite) => (finir = suite)));

    await laisserPasser(10);
    expect(atelier.peindre).not.toHaveBeenCalled();

    finir();
    await laisserPasser(3);
    expect(atelier.peindre).toHaveBeenCalled();
  });

  it('retient son geste pendant que l’écran défile, puis le reprend où il en était', async () => {
    await monter();
    await laisserPasser(5);
    expect(atelier.avancer).toHaveBeenCalled();
    atelier.peindre.mockClear();
    atelier.avancer.mockClear();

    window.dispatchEvent(new Event('scroll'));
    await laisserPasser(5);
    expect(atelier.peindre).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('scrollend'));
    await laisserPasser(20);
    expect(atelier.peindre).toHaveBeenCalled();
    expect(Math.max(...atelier.avancer.mock.calls.map(([pas]) => pas as number))).toBeLessThan(
      0.05,
    );
  });
});
