import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActionCoach, DemandeAuCoach, EvenementCoach } from '../shared/discussion';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { DiscussionService } from './discussion.service';
import { NotificationService } from './notification.service';

const SERIE: ActionCoach = {
  id: 5,
  outil: 'enregistrerSeries',
  titre: 'Squat',
  lignes: ['8 à 80 kg'],
  annulable: true,
  annulee: false,
};
const FIN: EvenementCoach = {
  nature: 'fin',
  reponse: { conversationId: 42, reply: 'Noté.', actions: [SERIE] },
};
const COUPURE = new HttpErrorResponse({ status: 0 });

describe('DiscussionService', () => {
  let discussion: DiscussionService;
  let flux: Subject<EvenementCoach>[];
  let athlete: string;

  const api = {
    listConversations: vi.fn(),
    getConversationMessages: vi.fn(),
    deleteConversation: vi.fn(),
    parlerAuCoach: vi.fn(),
    arreterLeCoach: vi.fn(),
    annulerAction: vi.fn(),
  };
  const seance = { hasActiveSession: vi.fn(), exercices: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    flux = [];
    athlete = 'alice';
    api.listConversations.mockReturnValue(of([]));
    api.parlerAuCoach.mockImplementation(() => {
      const suivant = new Subject<EvenementCoach>();
      flux.push(suivant);
      return suivant;
    });
    seance.hasActiveSession.mockReturnValue(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
        { provide: ActiveSessionService, useValue: seance },
      ],
    });
    discussion = TestBed.inject(DiscussionService);
    discussion.ouvrir();
  });

  const demandes = (): DemandeAuCoach[] => api.parlerAuCoach.mock.calls.map(([demande]) => demande);
  const textes = () => discussion.messages().map(({ texte }) => texte);
  const alertes = () =>
    TestBed.inject(NotificationService)
      .visibles()
      .map(({ ton }) => ton);

  it('writes the answer as it arrives, then keeps the final one', () => {
    discussion.envoyer(' 8 à 80 ');
    flux[0].next({ nature: 'conversation', id: 42 });
    flux[0].next({ nature: 'texte', morceau: 'Not' });

    expect(textes()).toEqual(['8 à 80', 'Not']);
    expect(discussion.enCours()).toBe(true);

    flux[0].next(FIN);
    flux[0].complete();

    expect(textes()).toEqual(['8 à 80', 'Noté.']);
    expect(discussion.messages()[1].actions).toEqual([SERIE]);
    expect(discussion.enCours()).toBe(false);
    expect(discussion.conversation()).toBe(42);
    expect(api.parlerAuCoach).toHaveBeenCalledTimes(1);
  });

  it('ignores a second send while the coach is answering', () => {
    discussion.envoyer('8 à 80');
    discussion.envoyer('8 à 80');

    expect(api.parlerAuCoach).toHaveBeenCalledTimes(1);
  });

  it('gives each new message its own key', () => {
    discussion.envoyer('8 à 80');
    flux[0].next(FIN);
    discussion.envoyer('8 à 80');

    expect(demandes()[0].cle).not.toBe(demandes()[1].cle);
    expect(demandes()[1].conversationId).toBe(42);
  });

  it('waits for the athlete to retry a message that never left', () => {
    discussion.envoyer('8 à 80');
    flux[0].error(COUPURE);

    expect(api.parlerAuCoach).toHaveBeenCalledTimes(1);
    expect(discussion.echec()?.raison).toBe('chat.horsLigne');
    expect(textes()).toEqual(['8 à 80']);

    discussion.reessayer();
    flux[1].next(FIN);

    expect(demandes()[1]).toEqual(demandes()[0]);
    expect(textes()).toEqual(['8 à 80', 'Noté.']);
    expect(discussion.echec()).toBeNull();
  });

  it('names the missing network when the service worker answers for it', () => {
    discussion.envoyer('8 à 80');
    flux[0].error(new HttpErrorResponse({ status: 504 }));

    expect(discussion.echec()?.raison).toBe('chat.horsLigne');
  });

  it.each([
    ['an error', (f: Subject<EvenementCoach>) => f.error(COUPURE)],
    ['a silent end', (f: Subject<EvenementCoach>) => f.complete()],
  ])('reconnects once with the same key after %s in the middle of an answer', (_, couper) => {
    discussion.envoyer('8 à 80');
    flux[0].next({ nature: 'texte', morceau: 'Not' });
    couper(flux[0]);

    expect(demandes()[1]).toEqual(demandes()[0]);
    expect(textes()).toEqual(['8 à 80', '']);

    flux[1].next({ nature: 'texte', morceau: 'Not' });
    couper(flux[1]);

    expect(api.parlerAuCoach).toHaveBeenCalledTimes(2);
    expect(discussion.echec()?.raison).toBe('chat.horsLigne');
  });

  it.each([
    [429, 'chat.quota'],
    [503, 'chat.error'],
  ])('tells a failure %i announced by the server', (statut, raison) => {
    discussion.envoyer('8 à 80');
    flux[0].next({ nature: 'erreur', statut });
    flux[0].complete();

    expect(discussion.echec()?.raison).toBe(raison);
    expect(discussion.enCours()).toBe(false);
    expect(api.parlerAuCoach).toHaveBeenCalledTimes(1);
  });

  it('asks the server to stop and keeps what it gives back', () => {
    api.arreterLeCoach.mockReturnValue(of(undefined));
    discussion.envoyer('Raconte');

    discussion.arreter();
    flux[0].next({
      nature: 'fin',
      reponse: { conversationId: 42, reply: 'Il était', actions: [] },
    });

    expect(api.arreterLeCoach).toHaveBeenCalledWith(demandes()[0].cle);
    expect(textes()).toEqual(['Raconte', 'Il était']);
  });

  it('stops alone when the server cannot be reached', () => {
    api.arreterLeCoach.mockReturnValue(throwError(() => COUPURE));
    discussion.envoyer('Raconte');
    flux[0].next({ nature: 'texte', morceau: 'Il était' });

    discussion.arreter();
    flux[0].next({ nature: 'texte', morceau: ' une fois' });

    expect(textes()).toEqual(['Raconte', 'Il était']);
    expect(discussion.enCours()).toBe(false);
  });

  it('strikes an action once undone', () => {
    discussion.envoyer('8 à 80');
    flux[0].next(FIN);
    api.annulerAction.mockReturnValue(of({ ...SERIE, annulee: true }));

    discussion.annuler(SERIE);

    expect(discussion.messages()[1].actions[0].annulee).toBe(true);
  });

  it('leaves the action as it is when the server refuses to undo', () => {
    discussion.envoyer('8 à 80');
    flux[0].next(FIN);
    api.annulerAction.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));

    discussion.annuler(SERIE);

    expect(discussion.messages()[1].actions[0].annulee).toBe(false);
    expect(alertes()).toEqual(['erreur']);
  });

  it('describes the session held on the phone, so the coach does not open another one', () => {
    seance.hasActiveSession.mockReturnValue(true);
    seance.exercices.mockReturnValue([
      { nom: 'Dips', series: [{ reps: 10, poids: null, faite: true }] },
    ]);

    discussion.envoyer('Il me reste quoi ?');

    expect(demandes()[0].seance).toContain('Dips : 10 x 0 kg faite');
  });

  it('shows a past conversation with its actions', () => {
    api.getConversationMessages.mockReturnValue(
      of([
        { role: 'USER', content: '8 à 80', actions: [] },
        { role: 'AI', content: 'Noté.', actions: [SERIE] },
      ]),
    );

    discussion.reprendre(7);

    expect(discussion.messages().map(({ auteur }) => auteur)).toEqual(['athlete', 'coach']);
    expect(discussion.messages()[1].actions).toEqual([SERIE]);
    expect(discussion.conversation()).toBe(7);
  });

  it('keeps the conversation when the athlete comes back, never for another account', () => {
    discussion.envoyer('8 à 80');
    flux[0].next(FIN);

    discussion.ouvrir();
    expect(textes()).toHaveLength(2);

    athlete = 'bob';
    discussion.ouvrir();
    expect(textes()).toEqual([]);
    expect(discussion.conversation()).toBeNull();
  });
});
