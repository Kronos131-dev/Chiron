import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, SessionGoogle } from '../../service/chiron-api';
import { NotificationService } from '../../service/notification.service';
import { ConnexionGoogle } from './connexion-google';

const PREUVE = { code: 'code-1', verificateur: 'v' };

function session(partiel: Partial<SessionGoogle['inscription'] & object> = {}): SessionGoogle {
  return {
    token: null,
    inscription: {
      email: 'zoe@test.fr',
      pseudoPropose: 'Zoé',
      compteExistant: false,
      pseudoExistant: null,
      ...partiel,
    },
  };
}

function refus(statut: number): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status: statut }));
}

describe('ConnexionGoogle', () => {
  const chironApi = {
    ouvrirSessionGoogle: vi.fn(),
    inscrireAvecGoogle: vi.fn(),
    rattacherAGoogle: vi.fn(),
    lierGoogle: vi.fn(),
  };
  const authService = { isLoggedIn: vi.fn(), saveToken: vi.fn() };
  const notifications = { succes: vi.fn() };
  let fixture: ComponentFixture<ConnexionGoogle>;
  let naviguer: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    Object.values(chironApi).forEach((f) => f.mockReset());
    authService.isLoggedIn.mockReset().mockReturnValue(false);
    authService.saveToken.mockReset();
    notifications.succes.mockReset();
    TestBed.configureTestingModule({
      imports: [ConnexionGoogle],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: chironApi },
        { provide: AuthService, useValue: authService },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    naviguer = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  function demander(intention: 'connexion' | 'liaison', retour = '/'): void {
    localStorage.setItem('chiron_google', JSON.stringify({ verificateur: 'v', intention, retour }));
  }

  function ouvrir(entrees: { code?: string; erreur?: string } = { code: 'code-1' }): void {
    fixture = TestBed.createComponent(ConnexionGoogle);
    Object.entries(entrees).forEach(([nom, valeur]) => fixture.componentRef.setInput(nom, valeur));
    fixture.detectChanges();
  }

  function texte(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  function saisir(nom: string, valeur: string): void {
    const champ = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      `input[name="${nom}"]`,
    )!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  }

  function cliquer(libelle: string): void {
    const bouton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((candidat) => candidat.textContent?.includes(libelle));
    if (!bouton) throw new Error(`bouton introuvable : ${libelle}`);
    bouton.click();
    fixture.detectChanges();
  }

  it('entre directement quand le compte Google est déjà lié', () => {
    demander('connexion', '/journal');
    chironApi.ouvrirSessionGoogle.mockReturnValue(of({ token: 'jwt', inscription: null }));

    ouvrir();

    expect(chironApi.ouvrirSessionGoogle).toHaveBeenCalledWith(PREUVE);
    expect(authService.saveToken).toHaveBeenCalledWith('jwt');
    expect(naviguer).toHaveBeenCalledWith('/journal', { replaceUrl: true });
    expect(localStorage.getItem('chiron_google')).toBeNull();
  });

  it('fait choisir son pseudo à un nouvel athlète, puis crée le compte', async () => {
    demander('connexion');
    chironApi.ouvrirSessionGoogle.mockReturnValue(of(session()));
    chironApi.inscrireAvecGoogle
      .mockReturnValueOnce(refus(409))
      .mockReturnValue(of({ token: 'j' }));
    ouvrir();
    await fixture.whenStable();

    cliquer('Créer mon compte');
    expect(texte()).toContain('Écris ton pseudo.');
    expect(chironApi.inscrireAvecGoogle).not.toHaveBeenCalled();
    saisir('pseudo', 'zoe@test.fr');
    cliquer('Créer mon compte');
    expect(texte()).toContain('ton email doit rester privé');
    expect(chironApi.inscrireAvecGoogle).not.toHaveBeenCalled();
    saisir('pseudo', 'Zoé');
    cliquer('Créer mon compte');
    expect(texte()).toContain('Ce pseudo est déjà pris');
    saisir('pseudo', 'zoe_m');
    cliquer('Créer mon compte');

    expect(chironApi.inscrireAvecGoogle).toHaveBeenLastCalledWith({
      preuve: PREUVE,
      username: 'zoe_m',
    });
    expect(authService.saveToken).toHaveBeenCalledWith('j');
  });

  it('demande le mot de passe quand l adresse appartient déjà à un compte', async () => {
    demander('connexion');
    chironApi.ouvrirSessionGoogle.mockReturnValue(of(session({ compteExistant: true })));
    chironApi.rattacherAGoogle.mockReturnValue(refus(403));
    ouvrir();
    await fixture.whenStable();

    expect(texte()).toContain('Un compte Chiron utilise déjà zoe@test.fr');
    saisir('pseudo', 'zoe');
    saisir('motDePasse', 'faux');
    cliquer('Lier et me connecter');

    expect(texte()).toContain('Identifiant ou mot de passe incorrect');
    expect(authService.saveToken).not.toHaveBeenCalled();
  });

  it('rappelle et remplit le nom du compte que Google vient de prouver', async () => {
    demander('connexion');
    chironApi.ouvrirSessionGoogle.mockReturnValue(
      of(session({ compteExistant: true, pseudoExistant: 'ZoeLift' })),
    );
    chironApi.rattacherAGoogle.mockReturnValue(of({ token: 'j' }));
    ouvrir();
    await fixture.whenStable();

    expect(texte()).toContain('Ton compte Chiron ZoeLift utilise déjà zoe@test.fr');
    saisir('motDePasse', 'juste');
    cliquer('Lier et me connecter');

    expect(chironApi.rattacherAGoogle).toHaveBeenCalledWith({
      preuve: PREUVE,
      username: 'ZoeLift',
      password: 'juste',
    });
  });

  it('lie le compte ouvert et revient aux réglages', () => {
    demander('liaison');
    authService.isLoggedIn.mockReturnValue(true);
    chironApi.lierGoogle.mockReturnValue(of(undefined));

    ouvrir();

    expect(chironApi.lierGoogle).toHaveBeenCalledWith(PREUVE);
    expect(notifications.succes).toHaveBeenCalled();
    expect(naviguer).toHaveBeenCalledWith('/settings', { replaceUrl: true });
  });

  it('refuse un retour que cet appareil n a pas demandé', () => {
    ouvrir();

    expect(texte()).toContain('a commencé sur un autre appareil');
    expect(chironApi.ouvrirSessionGoogle).not.toHaveBeenCalled();
  });

  it.each([0, 504])('reconnaît une coupure du réseau (%i)', (statut) => {
    demander('connexion');
    chironApi.ouvrirSessionGoogle.mockReturnValue(refus(statut));
    ouvrir();

    expect(texte()).toContain('Le serveur est injoignable');
  });

  it('explique un refus et ramène à la connexion', () => {
    demander('connexion');
    ouvrir({ erreur: 'refus' });

    expect(texte()).toContain("refusé l'accès");
    expect((fixture.nativeElement as HTMLElement).querySelector('a')?.getAttribute('href')).toBe(
      '/login',
    );
  });
});
