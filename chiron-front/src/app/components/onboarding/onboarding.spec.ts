import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, UserProfileSetup } from '../../service/chiron-api';
import { NavigationService } from '../../service/navigation.service';
import { OnboardingComponent } from './onboarding';

function profil(surcharge: Partial<UserProfileSetup> = {}): UserProfileSetup {
  return {
    isOnboarded: false,
    dateNaissance: null,
    sexe: null,
    tailleCm: null,
    poidsCorps: null,
    niveauExperience: null,
    objectifPrincipal: null,
    frequenceVisee: null,
    materielDisponible: [],
    blessures: null,
    preferences: null,
    ...surcharge,
  };
}

const COMPLET = profil({
  isOnboarded: true,
  dateNaissance: '1996-04-12',
  sexe: 'FEMME',
  tailleCm: 168,
  poidsCorps: 62,
  niveauExperience: 'INTERMEDIAIRE',
  objectifPrincipal: 'FORCE',
  frequenceVisee: 4,
  materielDisponible: ['BARRE'],
});

describe('OnboardingComponent', () => {
  let fixture: ComponentFixture<OnboardingComponent>;
  const chironApi = { getProfileSetup: vi.fn(), saveProfileSetup: vi.fn() };
  const router = { navigate: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    router.navigate.mockReset();
    chironApi.saveProfileSetup.mockReset().mockReturnValue(of({}));
    TestBed.configureTestingModule({
      imports: [OnboardingComponent],
      providers: [
        { provide: ChironApi, useValue: chironApi },
        { provide: Router, useValue: router },
        { provide: NavigationService, useValue: { revenir: vi.fn() } },
      ],
    });
  });

  function ouvrir(depart: UserProfileSetup): HTMLElement {
    chironApi.getProfileSetup.mockReturnValue(of(depart));
    fixture = TestBed.createComponent(OnboardingComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function valider(element: HTMLElement): void {
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
  }

  function etape(element: HTMLElement): string | null | undefined {
    return element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow');
  }

  function cliquer(element: HTMLElement, libelle: string): void {
    Array.from(element.querySelectorAll('button'))
      .find((bouton) => bouton.textContent?.includes(libelle))!
      .click();
    fixture.detectChanges();
  }

  it('ne demande que deux étapes à l inscription, sans rien exiger', () => {
    const element = ouvrir(profil());
    expect(element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuemax')).toBe('2');
    expect(element.textContent).not.toContain('Date de naissance');

    [1, 2].forEach(() => valider(element));

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(profil({ isOnboarded: true }));
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('« Plus tard » garde ce qui est déjà choisi et n invente rien', () => {
    const element = ouvrir(profil());
    element.querySelector<HTMLInputElement>('input[value="DEBUTANT"]')!.click();
    fixture.detectChanges();

    cliquer(element, 'Plus tard');

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(
      profil({ isOnboarded: true, niveauExperience: 'DEBUTANT' }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('enregistre tout à la dernière étape puis ouvre Aujourd hui', () => {
    const element = ouvrir(COMPLET);

    [1, 2, 3, 4].forEach(() => valider(element));

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(COMPLET);
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('garde les réponses quand l enregistrement échoue', () => {
    chironApi.saveProfileSetup.mockReturnValue(throwError(() => new Error('503')));
    const element = ouvrir(COMPLET);

    [1, 2, 3, 4].forEach(() => valider(element));

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Réessaie');
    expect(etape(element)).toBe('4');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
