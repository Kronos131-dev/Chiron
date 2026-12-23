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

  it('dit ce qui manque au lieu de griser le bouton', () => {
    const element = ouvrir(profil({ sexe: 'FEMME' }));

    valider(element);

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Indique encore ta date de naissance et ta taille.',
    );
    expect(etape(element)).toBe('1');
  });

  it('enregistre tout à la dernière étape puis ouvre Aujourd hui', () => {
    const element = ouvrir(COMPLET);

    [1, 2, 3, 4].forEach(() => valider(element));

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith({ ...COMPLET, isOnboarded: true });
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
