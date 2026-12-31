import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, UserProfileSetup } from '../../service/chiron-api';
import { NavigationService } from '../../service/navigation.service';
import { StatueService } from '../../service/statue.service';
import { OnboardingComponent } from './onboarding';

function profil(surcharge: Partial<UserProfileSetup> = {}): UserProfileSetup {
  return {
    isOnboarded: false,
    dateNaissance: null,
    sexe: null,
    tailleCm: null,
    poidsCorps: null,
    pratique: null,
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
  pratique: 'COURSE',
  niveauExperience: 'INTERMEDIAIRE',
  objectifPrincipal: 'FORCE',
  frequenceVisee: 4,
  materielDisponible: ['BARRE'],
});

describe('OnboardingComponent', () => {
  let fixture: ComponentFixture<OnboardingComponent>;
  const chironApi = { getProfileSetup: vi.fn(), saveProfileSetup: vi.fn() };
  const router = { navigate: vi.fn() };
  const statue = { charger: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    router.navigate.mockReset();
    statue.charger.mockReset();
    chironApi.saveProfileSetup.mockReset().mockReturnValue(of({}));
    TestBed.configureTestingModule({
      imports: [OnboardingComponent],
      providers: [
        { provide: ChironApi, useValue: chironApi },
        { provide: Router, useValue: router },
        { provide: NavigationService, useValue: { revenir: vi.fn() } },
        { provide: StatueService, useValue: statue },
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

  const MESURES: Partial<UserProfileSetup> = {
    dateNaissance: '1996-04-12',
    sexe: 'FEMME',
    tailleCm: 168,
    poidsCorps: 62,
  };

  it('exige les mesures qui servent aux calculs, sans pouvoir les passer', () => {
    const element = ouvrir(profil({ sexe: 'FEMME' }));
    expect(element.textContent).not.toContain('Plus tard');
    expect(element.querySelectorAll('app-requis')).toHaveLength(4);

    valider(element);

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Indique encore ta date de naissance, ta taille et ton poids.',
    );
    expect(etape(element)).toBe('1');
  });

  it('laisse vide tout ce qui ne sert qu au coach', () => {
    const element = ouvrir(profil(MESURES));

    [1, 2, 3, 4].forEach(() => valider(element));

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(
      profil({ ...MESURES, isOnboarded: true }),
    );
  });

  it('« Plus tard » garde ce qui est déjà choisi et n invente rien', () => {
    const element = ouvrir(profil(MESURES));
    valider(element);
    element.querySelector<HTMLInputElement>('input[value="DEBUTANT"]')!.click();
    fixture.detectChanges();

    cliquer(element, 'Plus tard');

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(
      profil({ ...MESURES, isOnboarded: true, niveauExperience: 'DEBUTANT' }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('garde le profil coureur choisi, même en passant la suite', () => {
    const element = ouvrir(profil(MESURES));
    valider(element);
    element.querySelector<HTMLInputElement>('input[value="COURSE"]')!.click();
    fixture.detectChanges();

    cliquer(element, 'Plus tard');

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(
      profil({ ...MESURES, isOnboarded: true, pratique: 'COURSE' }),
    );
  });

  it('enregistre tout à la dernière étape puis ouvre Aujourd hui', () => {
    const element = ouvrir(COMPLET);

    [1, 2, 3, 4].forEach(() => valider(element));

    expect(chironApi.saveProfileSetup).toHaveBeenCalledWith(COMPLET);
    expect(statue.charger).toHaveBeenCalledOnce();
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
