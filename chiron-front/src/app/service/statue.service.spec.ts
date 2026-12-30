import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Statue } from '../shared/statue';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { NavigationService } from './navigation.service';
import { NotificationService } from './notification.service';
import { StatueAffichee } from './statue-affichee';
import { StatueService } from './statue.service';

describe('StatueService', () => {
  const api = { getStatue: vi.fn(), updateStatue: vi.fn() };
  const erreur = vi.fn();
  const url = signal('/login');
  let athlete: string | null;
  let service: StatueService;
  let affichee: StatueAffichee;

  const allerSur = (chemin: string) => {
    url.set(chemin);
    TestBed.tick();
  };

  beforeEach(() => {
    localStorage.clear();
    athlete = null;
    url.set('/login');
    erreur.mockReset();
    api.getStatue.mockReset().mockReturnValue(of('atalante'));
    api.updateStatue.mockReset().mockImplementation((statue: Statue) => of(statue));
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: NavigationService, useValue: { url } },
        { provide: NotificationService, useValue: { erreur } },
        {
          provide: AuthService,
          useValue: { isLoggedIn: () => athlete !== null, getUsername: () => athlete },
        },
      ],
    });
    affichee = TestBed.inject(StatueAffichee);
    service = TestBed.inject(StatueService);
    TestBed.tick();
  });

  it('ne demande rien avant la connexion', () => {
    expect(api.getStatue).not.toHaveBeenCalled();
    expect(affichee.statue()).toBe('achille');
  });

  it('montre la statue de l’athlète dès sa connexion, une seule fois', () => {
    athlete = 'danae';
    allerSur('/');
    allerSur('/journal');

    expect(affichee.statue()).toBe('atalante');
    expect(api.getStatue).toHaveBeenCalledOnce();
  });

  it('redemande la statue quand un autre athlète prend le téléphone', () => {
    athlete = 'danae';
    allerSur('/');
    api.getStatue.mockReturnValue(of('achille'));
    athlete = 'hector';
    allerSur('/journal');

    expect(affichee.statue()).toBe('achille');
  });

  it('réessaie à l’écran suivant quand le serveur n’a pas répondu', () => {
    api.getStatue.mockReturnValueOnce(throwError(() => new Error('réseau')));
    athlete = 'danae';
    allerSur('/');
    expect(affichee.statue()).toBe('achille');

    allerSur('/journal');

    expect(affichee.statue()).toBe('atalante');
  });

  it('change tout de suite et l’enregistre', () => {
    service.choisir('atalante');

    expect(affichee.statue()).toBe('atalante');
    expect(api.updateStatue).toHaveBeenCalledWith('atalante');
  });

  it('n’enregistre rien quand la statue est déjà là', () => {
    service.choisir('achille');

    expect(api.updateStatue).not.toHaveBeenCalled();
  });

  it('revient à la statue d’avant et le dit quand le choix n’a pas pu être enregistré', () => {
    api.updateStatue.mockReturnValue(throwError(() => new Error('réseau')));

    service.choisir('atalante');

    expect(affichee.statue()).toBe('achille');
    expect(erreur).toHaveBeenCalledOnce();
  });

  it('garde le choix fait pendant que le serveur répondait encore', () => {
    const reponse = new Subject<Statue>();
    api.getStatue.mockReturnValue(reponse);
    athlete = 'danae';
    allerSur('/');

    service.choisir('atalante');
    reponse.next('achille');

    expect(affichee.statue()).toBe('atalante');
  });
});
