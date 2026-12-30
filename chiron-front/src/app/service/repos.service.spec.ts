import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from './chiron-api';
import { I18nService } from './i18n.service';
import { ReposService } from './repos.service';

const noteJouee = vi.fn();

class FauxHautParleur {
  readonly state = 'running';
  readonly currentTime = 0;
  readonly destination = {};
  createGain = () => ({
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  });
  createOscillator = () => ({ frequency: {}, connect: vi.fn(), start: noteJouee, stop: vi.fn() });
}

describe('ReposService', () => {
  const api = { getReposPrefs: vi.fn(), updateReposPrefs: vi.fn() };
  const creer = () => new ReposService(api as unknown as ChironApi, i18n as unknown as I18nService);
  const i18n = { t: (cle: string) => cle };
  let repos: ReposService;

  beforeEach(() => {
    vi.useFakeTimers();
    noteJouee.mockClear();
    vi.stubGlobal('AudioContext', FauxHautParleur);
    localStorage.clear();
    api.updateReposPrefs.mockReset().mockReturnValue(of(null));
    repos = creer();
  });

  afterEach(() => {
    repos.arreter();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("décompte puis s'arrête seul", () => {
    repos.demarrer(90);

    vi.advanceTimersByTime(30_000);
    expect(Math.round(repos.restant())).toBe(60);

    vi.advanceTimersByTime(60_000);
    expect(repos.enCours()).toBe(false);
  });

  it('sonne la reprise une seule fois sur le site', async () => {
    repos.demarrer(30);
    await vi.advanceTimersByTimeAsync(29_000);
    expect(noteJouee).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2_000);
    const notes = noteJouee.mock.calls.length;
    expect(notes).toBeGreaterThan(0);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(noteJouee).toHaveBeenCalledTimes(notes);
  });

  it('ne sonne pas quand le repos est passé', async () => {
    repos.demarrer(30);
    await vi.advanceTimersByTimeAsync(1_000);
    repos.arreter();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(noteJouee).not.toHaveBeenCalled();
  });

  it('ne descend jamais sous un quart de minute', () => {
    repos.demarrer(30);
    repos.ajuster(-15);
    repos.ajuster(-15);

    expect(repos.duree()).toBe(15);
  });

  it('part de trois minutes, puis garde le réglage choisi sans réseau', () => {
    expect(repos.prefs().defaut).toBe(180);

    api.updateReposPrefs.mockReturnValue(throwError(() => new Error()));
    repos.regler({ defaut: 120 });

    expect(creer().prefs()).toEqual({ defaut: 120, lourd: null, fin: null });
  });

  it('un ajustement en direct ne change pas le réglage', () => {
    repos.demarrer(180);
    repos.ajuster(15);

    expect(repos.duree()).toBe(195);
    expect(repos.prefs().defaut).toBe(180);
  });
});
