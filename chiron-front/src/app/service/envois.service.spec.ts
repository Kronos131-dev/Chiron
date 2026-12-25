import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { EnvoisService } from './envois.service';
import { NotificationService } from './notification.service';
import { ReseauService } from './reseau.service';

const SEANCE = { titre: 'Push', startTime: '2026-12-23T10:00:00', exercices: [] };
const SANS_RESEAU = () => throwError(() => new HttpErrorResponse({ status: 0 }));

describe('EnvoisService', () => {
  const api = { sauvegarderProgramme: vi.fn(), getProgrammeById: vi.fn() };
  const notifications = { succes: vi.fn(), erreur: vi.fn() };
  let athlete = 'alice';

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    athlete = 'alice';
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
  });

  function envoyer(): string | undefined {
    let sort: string | undefined;
    TestBed.inject(EnvoisService)
      .envoyer(SEANCE, null)
      .subscribe((s) => (sort = s));
    return sort;
  }

  it('garde la séance quand le réseau manque, même après un redémarrage', () => {
    api.sauvegarderProgramme.mockImplementation(SANS_RESEAU);

    expect(envoyer()).toBe('enAttente');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        { provide: NotificationService, useValue: notifications },
      ],
    });

    expect(TestBed.inject(EnvoisService).seancesEnAttente()[0].titre).toBe('Push');
  });

  it.each([502, 504])('garde la séance quand le serveur redémarre (%i)', (status) => {
    api.sauvegarderProgramme.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));

    expect(envoyer()).toBe('enAttente');
    expect(TestBed.inject(EnvoisService).seancesEnAttente()).toHaveLength(1);
  });

  it("laisse la séance à l'écran quand le téléphone est plein", () => {
    api.sauvegarderProgramme.mockImplementation(SANS_RESEAU);
    const ecrire = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('plein', 'QuotaExceededError');
    });
    const echec = vi.fn();
    TestBed.inject(EnvoisService).envoyer(SEANCE, null).subscribe({ error: echec });
    ecrire.mockRestore();

    expect(echec).toHaveBeenCalledOnce();
    expect(TestBed.inject(EnvoisService).seancesEnAttente()).toEqual([]);
  });

  it('renvoie la même clé au retour du réseau, une seule fois', () => {
    api.sauvegarderProgramme.mockImplementationOnce(SANS_RESEAU).mockReturnValue(of(''));
    envoyer();

    TestBed.inject(ReseauService).retrouve();
    TestBed.inject(EnvoisService).reprendre();

    const cles = api.sauvegarderProgramme.mock.calls.map(([, seance]) => seance.cleEnvoi);
    expect(cles).toEqual([SEANCE.startTime, SEANCE.startTime]);
    expect(TestBed.inject(EnvoisService).seancesEnAttente()).toEqual([]);
    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('ne garde pas une séance que le serveur refuse', () => {
    api.sauvegarderProgramme.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400 })),
    );
    const refus = vi.fn();
    TestBed.inject(EnvoisService).envoyer(SEANCE, null).subscribe({ error: refus });

    expect(refus).toHaveBeenCalledOnce();
    expect(TestBed.inject(EnvoisService).seancesEnAttente()).toEqual([]);
  });

  it("n'envoie jamais la séance d'un autre compte", () => {
    api.sauvegarderProgramme.mockImplementation(SANS_RESEAU);
    envoyer();
    api.sauvegarderProgramme.mockClear();
    athlete = 'bob';

    TestBed.inject(EnvoisService).reprendre();

    expect(api.sauvegarderProgramme).not.toHaveBeenCalled();
  });
});
