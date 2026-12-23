import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { CompteService, ProfilCompte } from './compte.service';

function profil(surcharge: Partial<ProfilCompte> = {}): ProfilCompte {
  return {
    username: 'alice',
    icon: 'alice.png',
    isAdmin: false,
    performanceTierLevel: 3,
    ...surcharge,
  };
}

describe('CompteService', () => {
  let compte: CompteService;
  const authService = { getUsername: vi.fn(), logout: vi.fn() };
  const chironApi = { getProfile: vi.fn(), getImageUrl: (nom: string) => `/images/${nom}` };

  beforeEach(() => {
    authService.getUsername.mockReset().mockReturnValue('alice');
    chironApi.getProfile.mockReset().mockReturnValue(of(profil()));
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ChironApi, useValue: chironApi },
      ],
    });
    compte = TestBed.inject(CompteService);
  });

  it('ne demande le profil qu une fois, même si chaque écran le réclame', () => {
    compte.charger();
    compte.charger();

    expect(chironApi.getProfile).toHaveBeenCalledOnce();
    expect(compte.avatar()).toBe('/images/alice.png');
  });

  it('n affiche pas d image à qui n en a pas choisi', () => {
    chironApi.getProfile.mockReturnValue(of(profil({ icon: 'default_icon.png' })));

    compte.charger();

    expect(compte.avatar()).toBeNull();
  });

  it('redemande le profil après un échec', () => {
    chironApi.getProfile.mockReturnValueOnce(throwError(() => new Error('503')));
    compte.charger();
    expect(compte.avatar()).toBeNull();

    compte.charger();

    expect(compte.avatar()).toBe('/images/alice.png');
  });

  it('oublie l athlète précédent à la déconnexion', () => {
    compte.charger();

    compte.seDeconnecter();

    expect(compte.nom()).toBe('');
    expect(compte.avatar()).toBeNull();
    expect(authService.logout).toHaveBeenCalledOnce();
  });
});
