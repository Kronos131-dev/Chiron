import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { ExerciceMontre } from '../../../../shared/poses';
import { PhotoAchille } from './photo';

const SQUAT: ExerciceMontre = {
  nomEn: 'Barbell Squat',
  typeEquipement: 'BARRE',
  mouvement: 'SQUAT',
  musclePrincipal: 'QUADRICEPS',
  musclesSecondaires: [],
};

@Component({
  imports: [PhotoAchille],
  template: `<app-photo-achille [exercice]="exercice()"><i>secours</i></app-photo-achille>`,
})
class Hote {
  readonly exercice = signal<ExerciceMontre | null>(SQUAT);
}

describe('PhotoAchille', () => {
  function monter() {
    const fixture = TestBed.createComponent(Hote);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const image = () => element.querySelector('img')?.getAttribute('src') ?? null;
    return { fixture, element, image };
  }

  it('montre l’image prête du mouvement, chargée seulement quand elle approche', () => {
    const { element, image } = monter();

    expect(image()).toBe('/images/poses/squat-barre-quadriceps.webp');
    expect(element.querySelector('img')!.getAttribute('loading')).toBe('lazy');
    expect(element.textContent).not.toContain('secours');
  });

  it('passe à l’image de secours quand aucune n’existe, puis reprend à l’exercice suivant', () => {
    const { fixture, element, image } = monter();

    element.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(image()).toBeNull();
    expect(element.textContent).toContain('secours');

    fixture.componentInstance.exercice.set({ ...SQUAT, nomEn: 'Front Barbell Squat' });
    fixture.detectChanges();
    expect(image()).toBe('/images/poses/squatAvant-barre-quadriceps.webp');
  });

  it('montre l’image de secours pour un exercice sans geste connu', () => {
    const { fixture, element } = monter();

    fixture.componentInstance.exercice.set(null);
    fixture.detectChanges();

    expect(element.textContent).toContain('secours');
  });
});
