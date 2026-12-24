import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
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

  it('propose les onglets dans l ordre, la nutrition en dernier', () => {
    const noms = Array.from(barre('/').querySelectorAll('a')).map((lien) =>
      lien.textContent?.trim(),
    );

    expect(noms).toEqual(["Aujourd'hui", 'Séances', 'Coach', 'Santé', 'Progrès', 'Nutrition']);
  });

  it('annonce l onglet courant, y compris depuis un écran intérieur', () => {
    const courants = barre('/programme/12/edit').querySelectorAll('[aria-current="page"]');

    expect(courants).toHaveLength(1);
    expect(courants[0].textContent).toContain('Séances');
  });

  it('taille le repère de l onglet courant sur le nombre d onglets affichés', () => {
    const repere = (url: string) => barre(url).querySelector<HTMLElement>('li[aria-hidden]')!;

    expect(repere('/fitbit').style.getPropertyValue('--onglets')).toBe('6');
    expect(repere('/fitbit').style.getPropertyValue('--onglet')).toBe('3');
    expect(repere('/nutrition').style.getPropertyValue('--onglets')).toBe('5');
  });

  it('devient la barre d Olympus dans la nutrition', () => {
    const liens = Array.from(barre('/nutrition/repas').querySelectorAll('a'));

    expect(liens.map((lien) => lien.textContent?.trim())).toEqual([
      'Chiron',
      'Bilan',
      'Repas',
      'Semaine',
      'Objectifs',
    ]);
    expect(liens[0].getAttribute('href')).toBe('/');
    const courants = liens.filter((lien) => lien.getAttribute('aria-current') === 'page');
    expect(courants.map((lien) => lien.textContent?.trim())).toEqual(['Repas']);
  });

  it('passe à la barre d Olympus dès le toucher, sans sous-menu dans Chiron', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      {
        path: 'nutrition',
        canActivate: [() => new Promise<boolean>(() => undefined)],
        children: [],
      },
    ]);
    barre('/');
    void router.navigateByUrl('/nutrition');
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    const rail = fixture.nativeElement.querySelector('nav:last-of-type') as HTMLElement;

    expect(rail.textContent).toContain('Olympus');
    expect(rail.textContent).not.toContain('Séances');
    expect(rail.querySelectorAll('ul ul')).toHaveLength(0);
  });

  it('ouvre le compte depuis le rail de l ordinateur', () => {
    barre('/');
    fixture.nativeElement.querySelector('nav:last-of-type button').click();

    expect(dialogue.ouvrirFeuille).toHaveBeenCalledWith(MenuCompte);
  });
});
