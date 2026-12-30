import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { SuiviSeanceService } from './suivi-seance.service';

describe('SuiviSeanceService', () => {
  let memoire: ActiveSessionService;
  let suivi: SuiviSeanceService;
  let cesser: (() => void) | undefined;
  const api = {
    suivreLaSeance: vi.fn(),
    oublierLaSeance: vi.fn(),
    getOrdresDeSeance: vi.fn(),
    conclureLOrdre: vi.fn(),
    getAssistantsConnectes: vi.fn(),
  };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    api.suivreLaSeance.mockReset().mockReturnValue(of(undefined));
    api.oublierLaSeance.mockReset().mockReturnValue(of(undefined));
    api.getOrdresDeSeance.mockReset().mockReturnValue(of([]));
    api.conclureLOrdre.mockReset().mockReturnValue(of(undefined));
    api.getAssistantsConnectes.mockReset().mockReturnValue(of([]));
    demarrer();
  });

  afterEach(() => {
    cesser?.();
    cesser = undefined;
    vi.useRealTimers();
  });

  function demarrer(): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
    memoire = TestBed.inject(ActiveSessionService);
    suivi = TestBed.inject(SuiviSeanceService);
  }

  function attendre(ms = 1000): void {
    TestBed.tick();
    vi.advanceTimersByTime(ms);
  }

  it('envoie chaque changement une fois, puis efface la copie à la fin', () => {
    memoire.start('7', 'Push', []);
    attendre();
    memoire.snapshot();
    attendre();
    expect(api.suivreLaSeance).toHaveBeenCalledOnce();

    memoire.titre.set('Pull');
    memoire.snapshot();
    attendre();
    expect(api.suivreLaSeance.mock.lastCall![0]).toMatchObject({ titre: 'Pull', exercices: [] });

    const { cle } = api.suivreLaSeance.mock.lastCall![0];
    memoire.clear();
    attendre();
    expect(api.oublierLaSeance).toHaveBeenCalledExactlyOnceWith(cle);
  });

  it("n'a jamais deux envois en vol, et finit par le dernier état", () => {
    const lent = new Subject<undefined>();
    api.suivreLaSeance.mockReturnValueOnce(lent);
    memoire.start('7', 'Push', []);
    attendre();
    memoire.titre.set('Pull');
    memoire.snapshot();
    attendre();
    expect(api.suivreLaSeance).toHaveBeenCalledOnce();

    lent.next(undefined);

    expect(api.suivreLaSeance).toHaveBeenCalledTimes(2);
    expect(api.suivreLaSeance.mock.lastCall![0].titre).toBe('Pull');
  });

  it('efface au lancement suivant une séance finie sans réseau', () => {
    memoire.start('7', 'Push', []);
    attendre();
    api.oublierLaSeance.mockReturnValue(throwError(() => ({ status: 0 })));
    memoire.clear();
    attendre();
    api.oublierLaSeance.mockReset().mockReturnValue(of(undefined));

    demarrer();
    suivi.init();

    expect(api.oublierLaSeance).toHaveBeenCalledOnce();
  });

  it("n'envoie rien d'une vieille séance tant qu'on ne la rouvre pas", () => {
    memoire.start('7', 'Push', []);
    demarrer();
    suivi.init();
    attendre();
    expect(api.suivreLaSeance).not.toHaveBeenCalled();

    cesser = suivi.suivre();
    expect(api.suivreLaSeance).toHaveBeenCalledOnce();
  });

  it.each([
    [[{ id: 1 }], 3],
    [[], 1],
  ])('relève les ordres sans cesse seulement avec un assistant relié', (assistants, releves) => {
    api.getAssistantsConnectes.mockReturnValue(of(assistants));
    memoire.start('7', 'Push', []);
    cesser = suivi.suivre();
    attendre(10_500);

    expect(api.getOrdresDeSeance).toHaveBeenCalledTimes(releves);
  });

  it("n'applique pas deux fois un ordre dont l'accusé s'est perdu", () => {
    const ordre = { id: 4, actions: [], reperes: [] };
    api.getOrdresDeSeance.mockReturnValue(of([ordre]));
    memoire.start('7', 'Push', []);
    suivi.relever();
    expect(suivi.ordres()).toEqual([ordre]);
    api.conclureLOrdre.mockReturnValueOnce(throwError(() => ({ status: 0 })));
    suivi.conclure(4, true);

    suivi.relever();

    expect(suivi.ordres()).toEqual([]);
    expect(api.conclureLOrdre).toHaveBeenCalledTimes(2);
  });
});
