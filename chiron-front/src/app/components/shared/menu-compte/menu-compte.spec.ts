import { DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../service/auth.service';
import { ChironApi } from '../../../service/chiron-api';
import { CompteService } from '../../../service/compte.service';
import { MenuCompte } from './menu-compte';

describe('MenuCompte', () => {
  let fixture: ComponentFixture<MenuCompte>;
  const reference = { close: vi.fn() };
  const authService = { getUsername: () => 'alice', getToken: () => 'jeton', logout: vi.fn() };
  const profil = { username: 'alice', icon: null, isAdmin: true, performanceTierLevel: 2 };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    reference.close.mockReset();
    authService.logout.mockReset();
    TestBed.configureTestingModule({
      imports: [MenuCompte],
      providers: [
        provideRouter([]),
        { provide: DialogRef, useValue: reference },
        { provide: AuthService, useValue: authService },
        { provide: ChironApi, useValue: { getProfile: () => of(profil) } },
      ],
    });
    TestBed.inject(CompteService).charger();
    fixture = TestBed.createComponent(MenuCompte);
    fixture.detectChanges();
  });

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function bouton(libelle: string): HTMLButtonElement | undefined {
    return Array.from(element().querySelectorAll('button')).find((candidat) =>
      candidat.textContent?.includes(libelle),
    );
  }

  it('mène au profil, aux progrès, aux exports et aux réglages', () => {
    const adresses = Array.from(element().querySelectorAll('a')).map((lien) =>
      lien.getAttribute('href'),
    );

    expect(adresses).toEqual(['/profile', '/statistics', '/exports', '/settings']);
    expect(element().textContent).toContain('alice');
  });

  it('se ferme en déconnectant l athlète', () => {
    bouton('Se déconnecter')?.click();

    expect(reference.close).toHaveBeenCalledOnce();
    expect(authService.logout).toHaveBeenCalledOnce();
  });
});
