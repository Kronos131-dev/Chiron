import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Compte } from '../geste';
import { SceneAchille } from '../scene/scene';
import { ExamenAchille, ExerciceAExaminer } from './examen';

@Component({ selector: 'app-scene-achille', template: '' })
class SceneFactice {
  readonly geste = input<string>();
  readonly charge = input<string>();
  readonly chaleurs = input<unknown>();
  readonly disques = input<unknown>();
  readonly marges = input<unknown>();
  readonly enMouvement = input<boolean>();
  readonly libelle = input<string>();
  readonly prete = output<void>();
  readonly assoupie = output<void>();
  readonly indisponible = output<void>();
  readonly compte = output<Compte | null>();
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

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    reference.close.mockReset();
    TestBed.configureTestingModule({
      imports: [ExamenAchille],
      providers: [
        provideRouter([]),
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
    fixture.detectChanges();
  });

  function cliquer(libelle: string): void {
    [...page.querySelectorAll('button')]
      .find((b) => (b.getAttribute('aria-label') ?? b.textContent)?.trim() === libelle)!
      .click();
    fixture.detectChanges();
  }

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

  it('affiche le mouvement et la répétition en cours, puis s’efface', () => {
    scene.compte.emit({ mouvement: 'pompe', repetition: 4, total: 10 });
    fixture.detectChanges();
    expect(page.textContent).toMatch(/Pompes\s*4\/10/);

    scene.compte.emit(null);
    fixture.detectChanges();
    expect(page.textContent).not.toContain('Pompes');
  });

  it('mène à la fiche', () => {
    cliquer('Voir la fiche');

    expect(reference.close).toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/exercice', 1]);
  });
});
