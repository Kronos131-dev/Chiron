import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChironApi } from '../../service/chiron-api';
import { EcouteurVocal } from '../../service/reconnaissance-vocale';
import { Chat } from './chat';

describe('Chat', () => {
  let fixture: ComponentFixture<Chat>;
  let chat: Chat;
  let ecouteur: EcouteurVocal;

  const api = {
    getProfileSetup: vi.fn(),
    listConversations: vi.fn(),
    sendMessage: vi.fn(),
  };
  const micro = { disponible: vi.fn(), demarrer: vi.fn(), arreter: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    api.getProfileSetup.mockReturnValue(of({ isOnboarded: true }));
    api.listConversations.mockReturnValue(of([]));
    api.sendMessage.mockReturnValue(of({ conversationId: 42, reply: 'Noté.' }));
    micro.disponible.mockResolvedValue(true);
    micro.demarrer.mockImplementation((_: string, e: EcouteurVocal) => (ecouteur = e));

    await TestBed.configureTestingModule({
      imports: [Chat],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: ChironApi, useValue: { ...api, getAvatarUrl: () => '', getImageUrl: () => '' } },
      ],
    })
      .overrideComponent(Chat, { set: { imports: [], template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(Chat);
    chat = fixture.componentInstance;
    chat.recognition = micro;
    fixture.detectChanges();
  });

  const cles = () => api.sendMessage.mock.calls.map((appel) => appel[4]);

  const dire = (message: string) => {
    chat.userInput.set(message);
    chat.onSend();
  };

  it('never sends a failed message again by itself', () => {
    vi.useFakeTimers();
    api.sendMessage.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503 })));

    dire('8 à 80');
    vi.advanceTimersByTime(5000);
    vi.useRealTimers();

    expect(api.sendMessage).toHaveBeenCalledTimes(1);
    expect(chat.isLoading()).toBe(false);
    expect(chat.enAttente()?.message).toBe('8 à 80');
  });

  it('retries with the same key, so the server can recognise the message', () => {
    api.sendMessage.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    dire('8 à 80');

    chat.reessayer();

    expect(cles()[0]).toBeTruthy();
    expect(cles()[1]).toBe(cles()[0]);
    expect(chat.enAttente()).toBeNull();
    expect(chat.messages().map((m) => m.content)).toEqual(['8 à 80', 'Noté.']);
  });

  it('gives each new message its own key', () => {
    dire('8 à 80');
    dire('8 à 80');

    expect(cles()[0]).not.toBe(cles()[1]);
  });

  it('ignores a second send while the coach is answering', () => {
    api.sendMessage.mockReturnValue(NEVER);

    dire('8 à 80');
    dire('8 à 80');

    expect(api.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('leaves the dictated text to be read before sending', async () => {
    await chat.toggleRecording();
    ecouteur.final('Dix répétitions à 80');

    expect(chat.userInput()).toBe('Dix répétitions à 80');
    expect(chat.isRecording()).toBe(false);
    expect(api.sendMessage).not.toHaveBeenCalled();
  });

  it('does not open the microphone when dictation is unavailable', async () => {
    micro.disponible.mockResolvedValue(false);

    await chat.toggleRecording();

    expect(micro.demarrer).not.toHaveBeenCalled();
    expect(chat.isRecording()).toBe(false);
  });

  it('stops listening when the screen is left', () => {
    fixture.destroy();

    expect(micro.arreter).toHaveBeenCalled();
  });
});
