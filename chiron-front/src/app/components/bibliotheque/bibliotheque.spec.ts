import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, ExerciceCatalogue } from '../../service/chiron-api';
import { Bibliotheque } from './bibliotheque';

const ROWING: ExerciceCatalogue = {
  id: 3,
  nomFr: 'Rowing à la barre',
  nomEn: 'Barbell row',
  alias: [],
  musclePrincipal: 'DOS',
  musclesSecondaires: [],
  typeEquipement: 'BARRE',
  mouvement: 'TIRAGE',
  difficulte: null,
  unilateral: false,
  photo: false,
  cardioType: null,
  wodType: null,
  famille: 'ROWING',
};

describe('Bibliotheque', () => {
  let ecran: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.setItem('chiron_lang', 'fr');
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'bibliotheque', component: Bibliotheque }],
          withComponentInputBinding(),
        ),
        {
          provide: ChironApi,
          useValue: {
            getCatalogue: () => of([ROWING]),
            getSexe: () => of(null),
            getPratiques: () => of([]),
            getProfile: () => EMPTY,
            getExerciceImageUrl: () => '',
          },
        },
      ],
    });
    ecran = await RouterTestingHarness.create();
    TestBed.inject(Router).initialNavigation();
  });

  const url = () => TestBed.inject(Router).url;
  const titre = () => ecran.routeNativeElement!.querySelector('app-rayons h2')?.textContent?.trim();

  async function toucher(texte: string): Promise<void> {
    const rayons = ecran.routeNativeElement!.querySelector('app-rayons')!;
    [...rayons.querySelectorAll('button')]
      .find((b) => (b.textContent! + b.ariaLabel).includes(texte))!
      .click();
    await ecran.fixture.whenStable();
  }

  it("garde l'endroit ouvert dans l'adresse, pour y revenir après une fiche", async () => {
    await ecran.navigateByUrl('/bibliotheque');
    await toucher('Dos');
    expect(url()).toBe('/bibliotheque?muscle=DOS');

    await toucher('Rowing');
    expect(url()).toBe('/bibliotheque?muscle=DOS&famille=ROWING');
    expect(titre()).toBe('Rowing');
  });

  it('remonte par l’historique quand on est venu du rayon, sans en empiler un de plus', async () => {
    await ecran.navigateByUrl('/bibliotheque');
    const reculer = vi.spyOn(TestBed.inject(Location), 'back');
    await toucher('Dos');

    await toucher('Retour');
    await vi.waitFor(() => expect(url()).toBe('/bibliotheque'));
    expect(reculer).toHaveBeenCalledOnce();
  });

  it('remonte au muscle quand on est arrivé droit sur un mouvement', async () => {
    await ecran.navigateByUrl('/bibliotheque?muscle=DOS&famille=ROWING');
    expect(titre()).toBe('Rowing');

    await toucher('Retour');
    expect(url()).toBe('/bibliotheque?muscle=DOS');
    expect(titre()).toBe('Dos');
  });
});
