import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  const authService = { login: vi.fn(), register: vi.fn() };
  const chironApi = { forgotPassword: vi.fn() };
  const router = { navigateByUrl: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    [
      authService.login,
      authService.register,
      chironApi.forgotPassword,
      router.navigateByUrl,
    ].forEach((f) => f.mockReset());
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ChironApi, useValue: chironApi },
        { provide: Router, useValue: router },
      ],
    });
    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  });

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function champ(libelle: string): HTMLInputElement {
    const etiquette = Array.from(element().querySelectorAll('label')).find((candidat) =>
      candidat.textContent?.includes(libelle),
    );
    return element().querySelector(`#${etiquette?.htmlFor}`)!;
  }

  function remplir(libelle: string, valeur: string): void {
    const saisie = champ(libelle);
    saisie.value = valeur;
    saisie.dispatchEvent(new Event('input'));
  }

  function cliquer(libelle: string): void {
    const cible = Array.from(element().querySelectorAll('button')).find((candidat) =>
      candidat.textContent?.includes(libelle),
    );
    if (!cible) throw new Error(`bouton introuvable : ${libelle}`);
    cible.click();
    fixture.detectChanges();
  }

  function alertes(): string[] {
    return Array.from(element().querySelectorAll('[role="alert"]')).map(
      (alerte) => alerte.textContent?.trim() ?? '',
    );
  }

  it('dit sous chaque champ ce qui manque, seulement après un essai', () => {
    expect(alertes()).toEqual([]);

    cliquer('Se connecter');

    expect(alertes()).toEqual(['Écris ton pseudo.', 'Écris ton mot de passe.']);
    expect(champ('Pseudo').getAttribute('aria-invalid')).toBe('true');
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('efface l erreur dès que le champ est rempli', () => {
    cliquer('Se connecter');

    remplir('Pseudo', 'alice');
    fixture.detectChanges();

    expect(alertes()).toEqual(['Écris ton mot de passe.']);
  });

  it('ouvre Aujourd hui une fois connecté', () => {
    authService.login.mockReturnValue(of({}));
    remplir('Pseudo', 'alice');
    remplir('Mot de passe', 'secret');

    cliquer('Se connecter');

    expect(authService.login).toHaveBeenCalledWith({ username: 'alice', password: 'secret' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it.each([
    [401, 'Identifiant ou mot de passe incorrect.'],
    [0, 'Le serveur est injoignable. Vérifie ta connexion, puis réessaie.'],
    [504, 'Le serveur est injoignable. Vérifie ta connexion, puis réessaie.'],
    [500, 'Le serveur a répondu 500. Réessaie dans un instant.'],
  ])('explique un refus %i', (status, message) => {
    authService.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    remplir('Pseudo', 'alice');
    remplir('Mot de passe', 'secret');

    cliquer('Se connecter');

    expect(alertes()).toEqual([message]);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it("demande le pseudo voulu à la création et dit s'il est déjà pris", () => {
    authService.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    cliquer('Créer un compte');
    remplir('Le pseudo que tu veux', '  ');
    remplir('Mot de passe', 'secret');
    cliquer('Créer mon compte');
    expect(alertes()).toEqual([
      'Écris ton pseudo.',
      'Écris une adresse email complète, comme prenom@exemple.fr.',
    ]);
    expect(authService.register).not.toHaveBeenCalled();
    remplir('Adresse email', 'zoe@test.fr');

    remplir('Le pseudo que tu veux', ' zoe_m ');
    cliquer('Créer mon compte');

    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'zoe_m', email: 'zoe@test.fr' }),
    );
    expect(alertes()).toEqual(['Ce pseudo est déjà pris. Choisis-en un autre.']);
  });

  it('refuse une adresse email comme pseudo, que tous les athlètes verraient', () => {
    cliquer('Créer un compte');
    remplir('Le pseudo que tu veux', 'zoe@test.fr');
    remplir('Adresse email', 'zoe@test.fr');
    remplir('Mot de passe', 'secret');

    cliquer('Créer mon compte');

    expect(alertes()).toEqual([expect.stringContaining('ton email doit rester privé')]);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('marque d une étoile chaque champ obligatoire de l inscription', () => {
    cliquer('Créer un compte');

    ['Le pseudo que tu veux', 'Adresse email', 'Mot de passe'].forEach((libelle) =>
      expect(champ(libelle).labels?.[0].textContent).toContain('*'),
    );
  });

  it('accepte une adresse email pour se connecter', () => {
    authService.login.mockReturnValue(of({}));
    remplir('Pseudo ou email', 'zoe@test.fr');
    remplir('Mot de passe', 'secret');

    cliquer('Se connecter');

    expect(authService.login).toHaveBeenCalledWith({ username: 'zoe@test.fr', password: 'secret' });
  });

  it('ne révèle pas si une adresse a un compte', () => {
    chironApi.forgotPassword.mockReturnValue(throwError(() => new Error('404')));
    cliquer('Mot de passe oublié ?');
    remplir('email', 'inconnu@exemple.fr');

    cliquer('Envoyer le lien');

    expect(element().querySelector('[role="status"]')?.textContent).toContain(
      'Si un compte utilise cette adresse',
    );
  });

  it('montre le mot de passe à la demande', () => {
    expect(champ('Mot de passe').type).toBe('password');

    element().querySelector<HTMLButtonElement>('button[aria-pressed]')?.click();
    fixture.detectChanges();

    expect(champ('Mot de passe').type).toBe('text');
  });

  it.each([
    ['/autoriser?client_id=a&state=b', '/autoriser?client_id=a&state=b'],
    ['//pirate.test', '/'],
    ['/\\pirate.test', '/'],
    ['https://pirate.test', '/'],
  ])('après connexion, « %s » mène à « %s »', (retour, attendu) => {
    authService.login.mockReturnValue(of({}));
    fixture.componentRef.setInput('retour', retour);
    remplir('Pseudo', 'athlete');
    remplir('Mot de passe', 'secret');

    cliquer('Se connecter');

    expect(router.navigateByUrl).toHaveBeenCalledWith(attendu);
  });
});
