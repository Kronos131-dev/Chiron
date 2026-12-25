import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../../service/chiron-api';
import type { Demonstration } from '../scene/scene';
import { SceneAchille } from '../scene/scene';
import { ExamenAchille, ExerciceAExaminer } from './examen';

const ETAPES: Demonstration = {
  trajectoire: true,
  duree: 4,
  etapes: [
    { rang: 0, effort: 'excentrique', duree: 2.5, debut: 0, fin: 2.5 },
    { rang: 1, effort: 'concentrique', duree: 1.5, debut: 2.5, fin: 4 },
  ],
};

const appels = {
  allerA: vi.fn(),
  reprendreA: vi.fn(),
  regarderDepuis: vi.fn(),
  faireLeTour: vi.fn(),
};

@Component({ selector: 'app-scene-achille', template: '' })
class SceneFactice {
  readonly geste = input<string>();
  readonly charge = input<string>();
  readonly chaleurs = input<unknown>();
  readonly disques = input<unknown>();
  readonly marges = input<unknown>();
  readonly enMouvement = input<boolean>();
  readonly ralenti = input<boolean>();
  readonly trajectoire = input<boolean>();
  readonly libelle = input<string>();
  readonly immersive = input<unknown>();
  readonly chargee = output<Demonstration>();
  readonly etape = output<number>();
  readonly avancement = output<number>();
  readonly tournee = output<void>();
  readonly prete = output<void>();
  readonly assoupie = output<void>();
  readonly indisponible = output<void>();
  allerA = appels.allerA;
  reprendreA = appels.reprendreA;
  regarderDepuis = appels.regarderDepuis;
  faireLeTour = appels.faireLeTour;
}

function exercice(id: number, nomFr: string, nomEn: string): ExerciceAExaminer {
  return {
    id,
    nomFr,
    nomEn,
    typeEquipement: 'BARRE',
    mouvement: null,
    musclePrincipal: 'PECTORAUX',
    musclesSecondaires: [],
  };
}

describe('ExamenAchille', () => {
  let fixture: ComponentFixture<ExamenAchille>;
  let page: HTMLElement;
  let scene: SceneFactice;
  const reference = { close: vi.fn() };
  const api = {
    getExerciceById: vi.fn((id: number) =>
      of({
        id,
        descriptionFr: `Décroche ${id}.\nDescends ${id}.\nPousse ${id}.`,
        descriptionEn: '',
      }),
    ),
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    [...Object.values(appels), reference.close].forEach((espion) => espion.mockReset());
    TestBed.configureTestingModule({
      imports: [ExamenAchille],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogRef, useValue: reference },
        {
          provide: DIALOG_DATA,
          useValue: {
            exercices: [
              exercice(1, 'Développé couché', 'Barbell Bench Press - Medium Grip'),
              exercice(2, 'Squat', 'Barbell Squat'),
            ],
            rang: 0,
            disques: [20, 5],
            depuisLaFiche: false,
          },
        },
      ],
    }).overrideComponent(ExamenAchille, {
      remove: { imports: [SceneAchille] },
      add: { imports: [SceneFactice] },
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ExamenAchille);
    fixture.detectChanges();
    page = fixture.nativeElement;
    scene = fixture.debugElement.query(
      ({ componentInstance }) => componentInstance instanceof SceneFactice,
    ).componentInstance;
    scene.prete.emit();
    scene.chargee.emit(ETAPES);
    fixture.detectChanges();
  });

  function cliquer(libelle: string): void {
    [...page.querySelectorAll('button')]
      .find((b) => (b.getAttribute('aria-label') ?? b.textContent)?.trim() === libelle)!
      .click();
    fixture.detectChanges();
  }

  it('montre la consigne de l’étape en cours', () => {
    scene.etape.emit(1);
    fixture.detectChanges();

    const visibles = [...page.querySelectorAll('.grid > p:not(.opacity-0)')];
    expect(visibles.map((p) => p.textContent?.trim())).toEqual(['Pousse 1.']);
  });

  it('se tait quand le geste a trop de temps pour savoir quelle consigne montrer', () => {
    scene.chargee.emit({
      ...ETAPES,
      etapes: [...ETAPES.etapes, { rang: 2, effort: 'passage', duree: 1, debut: 4, fin: 5 }],
    });
    fixture.detectChanges();

    expect(page.textContent).not.toContain('Pousse 1.');
  });

  it('fait défiler le mouvement à la main et l’arrête', () => {
    const curseur = page.querySelector<HTMLInputElement>('input[type="range"]')!;
    curseur.value = '3';
    curseur.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(appels.allerA).toHaveBeenCalledWith(3);
    expect(scene.enMouvement()).toBe(false);
  });

  it('se place au-dessus et propose de faire le tour', () => {
    cliquer('Dessus');
    expect(appels.regarderDepuis).toHaveBeenCalledWith('dessus');

    cliquer('Faire le tour');
    expect(appels.faireLeTour).toHaveBeenCalledWith(true);
  });

  it('oublie l’astuce dès qu’on a tourné une fois', () => {
    expect(page.textContent).toContain('Glisse pour tourner');

    scene.tournee.emit();
    fixture.detectChanges();

    expect(page.textContent).not.toContain('Glisse pour tourner');
    expect(localStorage.getItem('chiron_achille_apprivoise')).toBe('1');
  });

  it('passe à l’exercice suivant sans lui prêter la charge du premier', () => {
    expect(scene.disques()).toEqual([20, 5]);

    cliquer('Mouvement suivant');

    expect(page.querySelector('h2')?.textContent).toContain('Squat');
    expect(scene.geste()).toBe('squat');
    expect(scene.disques()).toBeNull();
  });

  it('propose de relancer le geste une fois Achille assoupi', () => {
    scene.assoupie.emit();
    fixture.detectChanges();

    expect(scene.enMouvement()).toBe(false);
    cliquer('Lancer le mouvement');
    expect(scene.enMouvement()).toBe(true);
  });

  it('mène à la fiche', () => {
    cliquer('Voir la fiche');

    expect(reference.close).toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/exercice', 1]);
  });
});
