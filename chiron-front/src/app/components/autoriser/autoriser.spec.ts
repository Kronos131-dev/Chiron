import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { Autoriser } from './autoriser';

describe('Autoriser', () => {
  let fixture: ComponentFixture<Autoriser>;
  const api = { getClientAssistant: vi.fn(), repondreAUnAssistant: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getClientAssistant.mockReset().mockReturnValue(of({ nom: 'Gemini', hote: 'google.test' }));
    api.repondreAUnAssistant.mockReset().mockReturnValue(NEVER);
    TestBed.configureTestingModule({
      imports: [Autoriser],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'athlete' } },
      ],
    });
    fixture = TestBed.createComponent(Autoriser);
  });

  function ouvrir(parametres: Record<string, string>): HTMLElement {
    Object.entries(parametres).forEach(([nom, valeur]) =>
      fixture.componentRef.setInput(nom, valeur),
    );
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const demande = {
    client_id: 'c1',
    redirect_uri: 'https://google.test/r',
    code_challenge: 'defi',
    code_challenge_method: 'S256',
    state: 'etat',
  };

  it('dit qui demande, vers où et pour quel compte avant tout accord', () => {
    const texte = ouvrir(demande).textContent;

    expect(texte).toContain('Gemini');
    expect(texte).toContain('google.test');
    expect(texte).toContain('athlete');
    expect(api.repondreAUnAssistant).not.toHaveBeenCalled();
  });

  it.each([
    ['Autoriser', true],
    ['Refuser', false],
  ])('« %s » envoie la réponse avec le défi reçu', (libelle, accordee) => {
    const element = ouvrir(demande);
    Array.from(element.querySelectorAll('button'))
      .find((bouton) => bouton.textContent?.trim() === libelle)!
      .click();

    expect(api.repondreAUnAssistant).toHaveBeenCalledWith({
      clientId: 'c1',
      redirection: 'https://google.test/r',
      defi: 'defi',
      methode: 'S256',
      etat: 'etat',
      accordee,
      lectureSeule: false,
    });
  });

  it('« Lecture seule » retire les droits d’écriture et le transmet', () => {
    const element = ouvrir(demande);
    element.querySelector<HTMLInputElement>('input[value="lecture"]')!.click();
    fixture.detectChanges();

    expect(element.textContent.match(/Interdit/g)).toHaveLength(2);
    Array.from(element.querySelectorAll('button'))
      .find((bouton) => bouton.textContent?.trim() === 'Autoriser')!
      .click();
    expect(api.repondreAUnAssistant).toHaveBeenCalledWith(
      expect.objectContaining({ accordee: true, lectureSeule: true }),
    );
  });

  it("n'offre aucun bouton si l'application est inconnue", () => {
    api.getClientAssistant.mockReturnValue(throwError(() => new Error()));

    expect(ouvrir(demande).querySelectorAll('button')).toHaveLength(0);
  });

  it('refuse une demande sans défi PKCE', () => {
    const { code_challenge: _, ...incomplete } = demande;

    expect(ouvrir(incomplete).querySelectorAll('button')).toHaveLength(0);
    expect(api.getClientAssistant).not.toHaveBeenCalled();
  });
});
