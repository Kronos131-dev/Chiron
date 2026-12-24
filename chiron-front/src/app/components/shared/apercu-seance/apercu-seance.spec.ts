import { ComponentFixture, DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApercuExercice, ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { ExamenService } from '../../../service/examen.service';
import { PhotographeService } from '../../../service/photographe.service';
import { ApercuSeance } from './apercu-seance';

function fiche(id: number, nomFr: string, nomEn: string): ExerciceCatalogue {
  return {
    id,
    nomFr,
    nomEn,
    alias: [],
    musclePrincipal: 'PECTORAUX',
    musclesSecondaires: [],
    typeEquipement: 'BARRE',
    mouvement: null,
    difficulte: null,
    unilateral: false,
    photo: false,
    cardioType: null,
    wodType: null,
  };
}

function apercu(exerciceDefinitionId: number | null, nom: string): ApercuExercice {
  return {
    exerciceDefinitionId,
    nom,
    nbSeries: 4,
    repsMin: 6,
    repsMax: 8,
    poidsMax: 82.5,
    dureeMin: 0,
  };
}

describe('ApercuSeance', () => {
  let fixture: ComponentFixture<ApercuSeance>;
  const examen = { ouvrir: vi.fn() };
  const COUCHE = fiche(1, 'Développé couché', 'Barbell Bench Press - Medium Grip');
  const SQUAT = fiche(2, 'Squat à la barre', 'Barbell Squat');

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    examen.ouvrir.mockReset();
    TestBed.configureTestingModule({
      imports: [ApercuSeance],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        {
          provide: ChironApi,
          useValue: {
            getCatalogue: () => of([COUCHE, SQUAT]),
            getExerciceImageUrl: () => '',
          },
        },
        { provide: ExamenService, useValue: examen },
        { provide: PhotographeService, useValue: { photo: async () => null } },
      ],
    });
    fixture = TestBed.createComponent(ApercuSeance);
  });

  function lignes(exercices: ApercuExercice[]): HTMLElement[] {
    fixture.componentRef.setInput('exercices', exercices);
    fixture.detectChanges();
    return [...fixture.nativeElement.querySelectorAll('li')];
  }

  it('retrouve la fiche par son nom quand la séance ne la désigne pas', () => {
    const [premiere] = lignes([apercu(null, 'squat a la barre')]);

    premiere.querySelector('button')!.click();

    expect(examen.ouvrir).toHaveBeenCalledWith([SQUAT], { rang: 0 });
  });

  it('ouvre l’exercice touché au milieu de toute la séance', () => {
    const [, maison, squat] = lignes([
      apercu(1, 'Développé couché'),
      apercu(null, 'Exercice maison'),
      apercu(2, 'Squat'),
    ]);
    expect(maison.querySelector('button')).toBeNull();
    expect(maison.textContent).toContain('4 × 6-8');

    squat.querySelector('button')!.click();

    expect(examen.ouvrir).toHaveBeenCalledWith([COUCHE, SQUAT], { rang: 1 });
  });
});
