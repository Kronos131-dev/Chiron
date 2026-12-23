import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, Profil } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { Profile } from './profile';

const profil = (changement: Partial<Profil> = {}): Profil => ({
  username: 'Danae',
  icon: null,
  isPublic: true,
  isMyCoach: false,
  amICoach: false,
  isAdmin: false,
  totalSessions: 42,
  averageSeriesPerMonth: 120,
  performanceTier: 'Spartiate',
  performanceTierLevel: 5,
  programmes: [{ id: 7, titre: 'Push', startTime: null, numberOfExercises: 5, totalSeries: 17 }],
  historiqueRecent: [],
  ...changement,
});

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  const api = {
    getProfile: vi.fn(),
    getPerformanceSummary: vi.fn(() => of({ exercises: [] })),
    updateProfileVisibility: vi.fn(),
    addCoach: vi.fn(() => of({})),
    removeCoach: vi.fn(() => of({})),
    getImageUrl: (nom: string) => `/api/images/${nom}`,
  };

  const ouvrir = async (affiche: Profil, id: string | null = null) => {
    api.getProfile.mockReturnValue(of(affiche));
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'Danae' } },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap(id ? { id } : {})) },
        },
      ],
    });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };
  const bouton = (racine: HTMLElement, texte: string) =>
    [...racine.querySelectorAll('button')].find(({ textContent }) => textContent!.includes(texte))!;

  const matchMediaDOrigine = window.matchMedia;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('chiron_rang_vu:Danae');
    window.matchMedia = () => ({ matches: true }) as MediaQueryList;
  });

  afterEach(() => {
    window.matchMedia = matchMediaDOrigine;
  });

  it('montre le monde du rang, puis celui choisi en aperçu, et revient', async () => {
    const page = await ouvrir(profil());
    expect(page.querySelector('app-portail')!.getAttribute('data-niveau')).toBe('5');

    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    bouton(page, 'Olympien').click();
    fixture.detectChanges();
    expect(page.querySelector('app-portail')!.getAttribute('data-niveau')).toBe('8');
    expect(page.querySelector('[role=status]')!.textContent).toContain('Olympien');

    bouton(page, 'Mon rang').click();
    fixture.detectChanges();
    expect(page.querySelector('app-portail')!.getAttribute('data-niveau')).toBe('5');
  });

  it('forge le cadre à la première ouverture après une montée, puis plus', async () => {
    localStorage.setItem('chiron_rang_vu:Danae', '4');
    const page = await ouvrir(profil());
    expect(page.querySelector('.forge')).not.toBeNull();
    expect(page.querySelector('[role=status]')!.textContent).toContain('Spartiate');

    bouton(page, 'Continuer').click();
    fixture.detectChanges();
    expect(page.querySelector('.forge')).toBeNull();

    TestBed.resetTestingModule();
    expect((await ouvrir(profil())).querySelector('.forge')).toBeNull();
  });

  it("remet l'interrupteur en place quand la visibilité n'a pas pu changer", async () => {
    const page = await ouvrir(profil());
    const reponse = new Subject<void>();
    api.updateProfileVisibility.mockReturnValue(reponse);
    const visible = page.querySelector<HTMLInputElement>('input[role=switch]')!;
    visible.click();
    fixture.detectChanges();
    expect(api.updateProfileVisibility).toHaveBeenCalledWith('Danae', false);
    expect(visible.checked).toBe(false);

    reponse.error(new Error('réseau'));
    fixture.detectChanges();
    expect(visible.checked).toBe(true);
  });

  it("propose de choisir comme coach sur le profil d'un autre, sans les rangs", async () => {
    const page = await ouvrir(profil({ username: 'Milon' }), 'Milon');
    expect(api.getPerformanceSummary).not.toHaveBeenCalled();
    expect(bouton(page, 'Olympien')).toBeUndefined();
    bouton(page, 'Choisir comme coach').click();
    expect(api.addCoach).toHaveBeenCalledWith('Danae', 'Milon');
  });

  it('ouvre le programme en édition pour le coach, en lecture pour les autres', async () => {
    const page = await ouvrir(profil({ username: 'Milon', amICoach: true }), 'Milon');
    const aller = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    bouton(page, 'Push').click();
    expect(aller).toHaveBeenCalledWith(['/programme', 7, 'edit'], {
      queryParams: { asUser: 'Milon' },
    });
  });
});
