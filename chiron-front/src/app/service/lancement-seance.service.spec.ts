import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from './active-session.service';
import { DialogueService } from './dialogue.service';
import { LancementSeanceService } from './lancement-seance.service';

describe('LancementSeanceService', () => {
  let lancement: LancementSeanceService;
  let seance: ActiveSessionService;
  const router = { navigate: vi.fn() };
  const dialogue = { confirmer: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    [router.navigate, dialogue.confirmer].forEach((f) => f.mockReset());
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: DialogueService, useValue: dialogue },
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

  it('ouvre la séance avec le coach sans passer par le serveur', async () => {
    await lancement.commencerAvecLeCoach();

    expect(router.navigate).toHaveBeenCalledWith(['/session', 'libre'], {
      queryParams: { interactive: 'true' },
    });
  });

  it('ne remplace pas une séance en cours par une séance avec le coach sans demander', async () => {
    seance.start('12', 'Push', []);
    dialogue.confirmer.mockResolvedValue(false);

    await lancement.commencerAvecLeCoach();

    expect(seance.routineId()).toBe('12');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
