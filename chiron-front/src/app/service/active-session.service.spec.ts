import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from './active-session.service';

const MINUTE_MS = 60_000;

function rouvrirLApplication(): ActiveSessionService {
  TestBed.resetTestingModule();
  return TestBed.inject(ActiveSessionService);
}

describe('ActiveSessionService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it('retrouve une séance fermée entre deux séries', () => {
    rouvrirLApplication().start('12', 'Push', []);
    vi.advanceTimersByTime(5 * MINUTE_MS);

    const apres = rouvrirLApplication();

    expect(apres.laisseeEnPlan()).toBe(true);
    expect(apres.routineId()).toBe('12');
  });

  it('repart de la dernière série validée, pas du début de la séance', () => {
    const seance = rouvrirLApplication();
    seance.start('12', 'Push', []);
    vi.advanceTimersByTime(50 * MINUTE_MS);
    seance.snapshot();
    vi.advanceTimersByTime(3 * MINUTE_MS);

    expect(rouvrirLApplication().laisseeEnPlan()).toBe(true);
  });

  it('laisse l’accueil proposer une séance oubliée depuis longtemps', () => {
    rouvrirLApplication().start('12', 'Push', []);
    vi.advanceTimersByTime(45 * MINUTE_MS);

    const apres = rouvrirLApplication();

    expect(apres.laisseeEnPlan()).toBe(false);
    expect(apres.hasActiveSession()).toBe(true);
  });

  it('ne reprend rien une fois la séance rangée', () => {
    const seance = rouvrirLApplication();
    seance.start('12', 'Push', []);
    seance.clear();

    expect(rouvrirLApplication().laisseeEnPlan()).toBe(false);
  });
});
