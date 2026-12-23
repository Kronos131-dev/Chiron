import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { DialogueService } from './dialogue.service';
import { LancementSeanceService } from './lancement-seance.service';
import { NotificationService } from './notification.service';

describe('LancementSeanceService', () => {
  let lancement: LancementSeanceService;
  let seance: ActiveSessionService;
  const router = { navigate: vi.fn() };
  const dialogue = { confirmer: vi.fn() };
  const chironApi = { sauvegarderProgramme: vi.fn() };
  const notifications = { erreur: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    [router.navigate, dialogue.confirmer, notifications.erreur].forEach((f) => f.mockReset());
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: DialogueService, useValue: dialogue },
        { provide: ChironApi, useValue: chironApi },
        { provide: NotificationService, useValue: notifications },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
    seance = TestBed.inject(ActiveSessionService);
    lancement = TestBed.inject(LancementSeanceService);
  });

  it('ouvre la séance sans question quand rien n est en cours', async () => {
    await lancement.commencer('12');

    expect(dialogue.confirmer).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/session', '12']);
  });

  it('reprend la même séance sans rien effacer', async () => {
    seance.start('12', 'Push', []);

    await lancement.commencer('12');

    expect(dialogue.confirmer).not.toHaveBeenCalled();
    expect(seance.routineId()).toBe('12');
  });

  it('garde la séance en cours si l athlète refuse de la remplacer', async () => {
    seance.start('12', 'Push', []);
    dialogue.confirmer.mockResolvedValue(false);

    await lancement.commencer('13');

    expect(seance.routineId()).toBe('12');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('n abandonne qu après confirmation', async () => {
    seance.start('12', 'Push', []);
    dialogue.confirmer.mockResolvedValue(true);

    await lancement.abandonner();

    expect(seance.hasActiveSession()).toBe(false);
  });

  it('ouvre la séance avec le coach sur l identifiant créé par le serveur', () => {
    chironApi.sauvegarderProgramme.mockReturnValue(of('Séance enregistrée, ID: 91'));

    lancement.commencerAvecLeCoach();

    expect(router.navigate).toHaveBeenCalledWith(['/session', '91'], {
      queryParams: { interactive: 'true' },
    });
  });

  it('prévient quand la séance avec le coach ne peut pas être créée', () => {
    chironApi.sauvegarderProgramme.mockReturnValue(throwError(() => new Error('503')));

    lancement.commencerAvecLeCoach();

    expect(notifications.erreur).toHaveBeenCalledOnce();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
