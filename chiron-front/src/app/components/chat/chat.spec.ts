import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { CompteService } from '../../service/compte.service';
import { DiscussionService } from '../../service/discussion.service';
import { I18nService } from '../../service/i18n.service';
import { ActionCoach, messageDe, reponseAttendue } from '../../shared/discussion';
import { Chat } from './chat';

const PESEE: ActionCoach = {
  id: 5,
  outil: 'enregistrerPesee',
  titre: 'Pesée',
  lignes: ['82,4 kg'],
  annulable: true,
  annulee: false,
};

describe('Chat', () => {
  let fixture: ComponentFixture<Chat>;
  let discussion: DiscussionService;

  const api = {
    getProfileSetup: vi.fn(),
    listConversations: vi.fn(),
    parlerAuCoach: vi.fn(),
    annulerAction: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    api.getProfileSetup.mockReturnValue(of({ isOnboarded: true }));
    api.listConversations.mockReturnValue(of([]));
    api.parlerAuCoach.mockReturnValue(NEVER);
    TestBed.configureTestingModule({
      imports: [Chat],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        {
          provide: CompteService,
          useValue: {
            charger: () => undefined,
            avatar: signal(null),
            nom: signal('Alice'),
            niveauDeRang: signal(0),
          },
        },
      ],
    });
    TestBed.inject(I18nService).setLang('fr');
    discussion = TestBed.inject(DiscussionService);
    fixture = TestBed.createComponent(Chat);
    fixture.detectChanges();
  });

  const ecran = () => fixture.nativeElement as HTMLElement;
  const bouton = (nom: string) =>
    [...ecran().querySelectorAll('button')].find(
      (b) => b.getAttribute('aria-label') === nom || b.textContent.trim() === nom,
    );
  const montrer = (...messages: ReturnType<typeof messageDe>[]) => {
    discussion.messages.set(messages);
    fixture.detectChanges();
  };

  it('sends a suggestion as if it had been typed', () => {
    bouton('Quels muscles ai-je négligés ?')!.click();

    expect(api.parlerAuCoach.mock.calls[0][0].message).toBe('Quels muscles ai-je négligés ?');
  });

  it('tells what the coach is doing before the first word', () => {
    montrer(messageDe('athlete', 'Bilan'), { ...reponseAttendue(), outil: 'lireSeances' });
    expect(ecran().textContent).toContain('Je relis tes séances…');

    montrer(messageDe('athlete', 'Bilan'), { ...reponseAttendue(), outil: 'outilInconnu' });
    expect(ecran().textContent).toContain('Chiron réfléchit…');
  });

  it('shows what was written and undoes it on demand', () => {
    montrer(messageDe('athlete', 'Je pèse 82,4'), messageDe('coach', '**Noté.**', [PESEE]));
    expect(ecran().querySelector('strong')?.textContent).toBe('Noté.');
    expect(ecran().textContent).toContain('82,4 kg');
    api.annulerAction.mockReturnValue(of({ ...PESEE, annulee: true }));

    bouton('Annuler : Pesée')!.click();
    fixture.detectChanges();

    expect(api.annulerAction).toHaveBeenCalledWith(5);
    expect(ecran().textContent).toContain('Annulé');
    expect(bouton('Annuler : Pesée')).toBeUndefined();
  });

  it('never runs what a message contains', () => {
    montrer(messageDe('coach', '<img src=x onerror="alert(1)"><script>alert(1)</script>ok'));

    expect(ecran().querySelector('script')).toBeNull();
    expect(ecran().querySelector('app-message img')?.hasAttribute('onerror')).toBe(false);
  });

  it('offers the external assistant for a heavy request only', () => {
    montrer(messageDe('athlete', 'Construis un cycle de force'), messageDe('coach', 'Voilà.'));
    expect(ecran().textContent).toContain('Pour aller plus loin');

    montrer(messageDe('athlete', '8 à 80'), messageDe('coach', 'Noté.'));
    expect(ecran().textContent).not.toContain('Pour aller plus loin');
  });
});
