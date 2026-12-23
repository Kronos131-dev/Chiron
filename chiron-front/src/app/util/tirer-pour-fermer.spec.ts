import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { amortir, doitFermer, tirerPourFermer, vitesseDe } from './tirer-pour-fermer';

describe('doitFermer', () => {
  it('ferme au quart de la hauteur ou sur un geste vif', () => {
    expect(doitFermer(210, 800, 0)).toBe(true);
    expect(doitFermer(60, 800, 0.9)).toBe(true);
    expect(doitFermer(60, 800, 0.1)).toBe(false);
  });

  it('ne ferme jamais vers le haut', () => {
    expect(doitFermer(-300, 800, 2)).toBe(false);
  });
});

describe('vitesseDe', () => {
  it('ne retient que la fin du geste', () => {
    const releves = [
      { x: 0, y: 0, ms: 0 },
      { x: 0, y: 300, ms: 200 },
      { x: 0, y: 300, ms: 900 },
      { x: 0, y: 300, ms: 950 },
    ];

    expect(vitesseDe(releves)).toBe(0);
  });
});

describe('amortir', () => {
  it('résiste de plus en plus vers le haut', () => {
    expect(amortir(40)).toBe(40);
    expect(amortir(-100)).toBeGreaterThan(-25);
  });
});

describe('tirerPourFermer', () => {
  const panneau = document.createElement('div');
  const poignee = document.createElement('div');
  const contenu = document.createElement('div');
  const fermer = vi.fn();
  let detacher: () => void;

  beforeEach(() => {
    fermer.mockClear();
    panneau.style.transform = '';
    contenu.scrollTop = 0;
    panneau.append(poignee, contenu);
    Object.defineProperty(panneau, 'offsetHeight', { value: 600, configurable: true });
    detacher = tirerPourFermer({ panneau, poignee, contenu, voile: null, fermer });
  });

  afterEach(() => detacher());

  function toucher(zone: HTMLElement, type: string, y: number): void {
    const evenement = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(evenement, { touches: [{ clientX: 0, clientY: y }] });
    zone.dispatchEvent(evenement);
  }

  it('suit le doigt puis se ferme passé le seuil', () => {
    toucher(poignee, 'touchstart', 100);
    toucher(poignee, 'touchmove', 300);
    expect(panneau.style.transform).toBe('translateY(200px)');

    toucher(poignee, 'touchend', 300);
    expect(fermer).toHaveBeenCalledOnce();
  });

  it('laisse défiler un contenu qui n est pas en haut', () => {
    contenu.scrollTop = 40;
    toucher(contenu, 'touchstart', 100);
    toucher(contenu, 'touchmove', 300);
    toucher(contenu, 'touchend', 300);

    expect(panneau.style.transform).toBe('');
    expect(fermer).not.toHaveBeenCalled();
  });
});
