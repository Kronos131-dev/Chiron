import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Atelier } from '../atelier';
import type { Compte } from '../geste';
import { Locataire, Plateau } from '../plateau';
import { SceneAchille } from './scene';

const UNE_IMAGE_MS = 17;

class TailleFactice {
  observe = vi.fn();
  disconnect = vi.fn();
}

function atelierFactice(compiler: () => Promise<void>) {
  return {
    orbite: { enMouvement: false, suivre: vi.fn() },
    moment: null as { compte: Compte | null } | null,
    jouer: vi.fn(),
    compiler: vi.fn(compiler),
    lester: vi.fn(),
    chauffer: vi.fn(),
    ajuster: vi.fn(),
    tenirLaCadence: vi.fn(),
    avancer: vi.fn(),
    peindre: vi.fn(),
  };
}

describe('SceneAchille', () => {
  let fixture: ComponentFixture<SceneAchille>;
  let atelier: ReturnType<typeof atelierFactice>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('ResizeObserver', TailleFactice);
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

  it('s’arrête après une minute sans qu’on y touche, et repart quand on le relance', async () => {
    await monter();
    const assoupie = vi.fn(() => fixture.componentRef.setInput('enMouvement', false));
    fixture.componentInstance.assoupie.subscribe(assoupie);

    await vi.advanceTimersByTimeAsync(55_000);
    expect(assoupie).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(6000);
    TestBed.tick();
    await laisserPasser(5);
    expect(assoupie).toHaveBeenCalledOnce();
    atelier.peindre.mockClear();
    await laisserPasser(50);
    expect(atelier.peindre).not.toHaveBeenCalled();

    fixture.componentRef.setInput('enMouvement', true);
    TestBed.tick();
    await laisserPasser(50);
    expect(atelier.peindre.mock.calls.length).toBeGreaterThan(20);
  });

  it('annonce une répétition une seule fois, puis la suivante', async () => {
    await monter();
    const annonces = vi.fn();
    fixture.componentInstance.compte.subscribe(annonces);
    const compte = (repetition: number): Compte => ({ mouvement: 'pompe', repetition, total: 10 });

    atelier.moment = { compte: compte(4) };
    await laisserPasser(10);
    atelier.moment = { compte: compte(5) };
    await laisserPasser(10);
    atelier.moment = { compte: null };
    await laisserPasser(10);

    expect(annonces.mock.calls.map(([annonce]) => annonce?.repetition ?? null)).toEqual([
      4,
      5,
      null,
    ]);
  });
});
