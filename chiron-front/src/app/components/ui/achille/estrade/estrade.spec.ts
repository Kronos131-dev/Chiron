import { Component, input, output } from '@angular/core';
import {
  ComponentFixture,
  DeferBlockBehavior,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SceneAchille } from '../scene/scene';
import type { ExerciceAPhotographier } from '../studio';
import { EstradeAchille } from './estrade';

@Component({ selector: 'app-scene-achille', template: '' })
class SceneFactice {
  readonly geste = input<string>();
  readonly charge = input<string>();
  readonly chaleurs = input<unknown>();
  readonly disques = input<unknown>();
  readonly marges = input<unknown>();
  readonly repetitions = input<number>();
  readonly reprise = input<number>();
  readonly enMouvement = input<boolean>();
  readonly libelle = input<string>();
  readonly terminee = output<void>();
  readonly indisponible = output<void>();
}

function exercice(nomEn: string): ExerciceAPhotographier {
  return {
    nomEn,
    typeEquipement: 'BARRE',
    mouvement: null,
    musclePrincipal: null,
    musclesSecondaires: [],
  };
}

describe('EstradeAchille', () => {
  let fixture: ComponentFixture<EstradeAchille>;
  const rangs: (number | null)[] = [];

  beforeEach(async () => {
    rangs.length = 0;
    TestBed.configureTestingModule({
      imports: [EstradeAchille],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    }).overrideComponent(EstradeAchille, {
      remove: { imports: [SceneAchille] },
      add: { imports: [SceneFactice] },
    });
    await TestBed.compileComponents();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  async function monter(exercices: ExerciceAPhotographier[]): Promise<void> {
    fixture = TestBed.createComponent(EstradeAchille);
    fixture.componentInstance.rang.subscribe((rang) => rangs.push(rang));
    fixture.componentRef.setInput('exercices', exercices);
    fixture.detectChanges();
    const [bloc] = await fixture.getDeferBlocks();
    await bloc?.render(DeferBlockState.Complete);
    fixture.detectChanges();
  }

  const scene = (): SceneFactice =>
    fixture.debugElement.query(({ componentInstance }) => componentInstance instanceof SceneFactice)
      .componentInstance;

  function finir(): void {
    scene().terminee.emit();
    vi.runAllTimers();
    fixture.detectChanges();
  }

  it('montre chaque exercice à son tour, puis se fige sur le premier', async () => {
    await monter([
      exercice('Barbell Squat'),
      exercice('Unheard-of Lift'),
      exercice('Barbell Bench Press - Medium Grip'),
    ]);
    expect(scene().geste()).toBe('squat');

    finir();
    expect(scene().geste()).toBe('developpeCouche');
    expect(scene().repetitions()).toBe(3);

    finir();
    expect(scene().geste()).toBe('squat');
    expect(scene().repetitions()).toBe(0);
    expect(rangs).toEqual([0, 2, 0]);

    finir();
    expect(scene().geste()).toBe('squat');
  });

  it('s’efface quand rien ne peut être démontré', async () => {
    await monter([exercice('Unheard-of Lift')]);

    expect(fixture.nativeElement.querySelector('app-scene-achille, button')).toBeNull();
    expect(rangs).toEqual([null]);
  });

  it('demande à être agrandie sur l’exercice à l’écran', async () => {
    await monter([exercice('Unheard-of Lift'), exercice('Barbell Squat')]);
    const agrandi = vi.fn();
    fixture.componentInstance.agrandir.subscribe(agrandi);

    fixture.nativeElement.querySelector('button').click();

    expect(agrandi).toHaveBeenCalledWith(1);
  });
});
