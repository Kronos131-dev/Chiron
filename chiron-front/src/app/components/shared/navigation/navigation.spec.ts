import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EMPTY } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../service/auth.service';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { NavigationService } from '../../../service/navigation.service';
import { MenuCompte } from '../menu-compte/menu-compte';
import { Navigation } from './navigation';

describe('Navigation', () => {
  let fixture: ComponentFixture<Navigation>;
  const dialogue = { ouvrirFeuille: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    TestBed.configureTestingModule({
      imports: [Navigation],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: { getProfile: () => EMPTY } },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        { provide: DialogueService, useValue: dialogue },
      ],
    });
    fixture = TestBed.createComponent(Navigation);
  });

  function barre(url: string): HTMLElement {
    TestBed.inject(NavigationService).url.set(url);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('nav');
  }

  it('propose les cinq onglets dans l ordre', () => {
    const noms = Array.from(barre('/').querySelectorAll('a')).map((lien) =>
      lien.textContent?.trim(),
    );

    expect(noms).toEqual(["Aujourd'hui", 'Séances', 'Coach', 'Nutrition', 'Progrès']);
  });

  it('annonce l onglet courant, y compris depuis un écran intérieur', () => {
    const courants = barre('/programme/12/edit').querySelectorAll('[aria-current="page"]');

    expect(courants).toHaveLength(1);
    expect(courants[0].textContent).toContain('Séances');
  });

  it('ouvre le compte depuis le rail de l ordinateur', () => {
    barre('/');
    fixture.nativeElement.querySelector('nav:last-of-type button').click();

    expect(dialogue.ouvrirFeuille).toHaveBeenCalledWith(MenuCompte);
  });
});
