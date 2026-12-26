import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../service/auth.service';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { NavigationService } from '../../../service/navigation.service';
import { Guide } from '../guide/guide';
import { MenuCompte } from '../menu-compte/menu-compte';
import { HeaderComponent } from './header';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let navigation: NavigationService;
  const dialogue = { ouvrirFeuille: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    dialogue.ouvrirFeuille.mockReset();
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: { getProfile: vi.fn().mockReturnValue(of({})) } },
        { provide: AuthService, useValue: { getUsername: () => 'alice', logout: vi.fn() } },
        { provide: DialogueService, useValue: dialogue },
      ],
    });
    navigation = TestBed.inject(NavigationService);
    fixture = TestBed.createComponent(HeaderComponent);
  });

  function element(): HTMLElement {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function bouton(nom: string): HTMLButtonElement | null {
    return element().querySelector(`button[aria-label="${nom}"]`);
  }

  it('affiche le titre de l écran dans un titre de premier niveau', () => {
    fixture.componentRef.setInput('title', 'Journal');

    expect(element().querySelector('h1')?.textContent).toContain('Journal');
  });

  it('ouvre la feuille du compte depuis l avatar', () => {
    bouton('Ouvrir le menu du compte')?.click();

    expect(dialogue.ouvrirFeuille).toHaveBeenCalledWith(MenuCompte);
  });

  it('revient à la page précédente quand aucune adresse n est donnée', () => {
    const revenir = vi.spyOn(navigation, 'revenir').mockImplementation(() => undefined);
    fixture.componentRef.setInput('showBack', true);

    bouton('Retour')?.click();

    expect(revenir).toHaveBeenCalledOnce();
  });

  it('montre les sections de l onglet courant', () => {
    navigation.url.set('/journal');

    const sections = Array.from(element().querySelectorAll('app-sections a')).map((lien) =>
      lien.getAttribute('href'),
    );

    expect(sections).toEqual(['/programme', '/journal', '/bibliotheque']);
  });

  it('ne montre sur grand écran que les sections absentes du rail', () => {
    navigation.url.set('/journal');
    expect(element().querySelector('app-sections')?.classList).toContain('lg:hidden');

    navigation.url.set('/statistics');
    expect(element().querySelector('app-sections')?.classList).not.toContain('lg:hidden');
    expect(element().querySelector('header')?.classList).toContain('sections-hors-rail');
  });
});
