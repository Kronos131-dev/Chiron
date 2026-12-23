import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EMPTY, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { MenuExercice } from './menu-exercice';

const CURL = {
  id: 7,
  nomFr: 'Curl haltères',
  nomEn: 'Curl',
  typeEquipement: 'HALTERES',
  musclePrincipal: 'BICEPS',
  charges: 2,
  unilateral: false,
  alias: [],
} as unknown as ExerciceCatalogue;

describe('MenuExercice', () => {
  const exercices = signal<ExerciceForm[]>([]);
  let fixture: ComponentFixture<MenuExercice>;
  let element: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    exercices.set([{ id: 'c', nom: 'Curl haltères', definitionId: 7, charges: 2, series: [] }]);
    TestBed.configureTestingModule({
      imports: [MenuExercice],
      providers: [
        provideRouter([]),
        {
          provide: ChironApi,
          useValue: { getCatalogue: () => of([CURL]), getReposPrefs: () => EMPTY },
        },
        { provide: DialogRef, useValue: { close: () => undefined } },
        {
          provide: DIALOG_DATA,
          useValue: {
            id: 'c',
            liste: {
              exercices,
              changer: (_id: string, changement: Partial<ExerciceForm>) =>
                exercices.update(([exercice]) => [{ ...exercice, ...changement }]),
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(MenuExercice);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  const choix = () =>
    [...element.querySelectorAll('app-segments label')].map((l) => l.textContent?.trim());

  it('laisse noter le poids par haltère ou au total', () => {
    expect(choix()).toEqual(['Par haltère', 'Au total']);

    element.querySelectorAll<HTMLInputElement>('app-segments input')[1].click();
    fixture.detectChanges();

    expect(exercices()[0].charges).toBe(1);
    expect(element.textContent).toContain('Noter 60 compte 60 kg');
  });

  it('ne compte plus qu’une haltère quand on passe à un bras, et revient à deux ensuite', () => {
    const interrupteur = element.querySelector<HTMLInputElement>('[role=switch]')!;

    interrupteur.click();
    fixture.detectChanges();
    expect(exercices()[0]).toMatchObject({ unilateral: true, charges: 1 });
    expect(choix()).toEqual([]);

    interrupteur.click();
    expect(exercices()[0]).toMatchObject({ unilateral: false, charges: 2 });
  });
});
