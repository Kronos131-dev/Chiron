import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PhotographeService } from '../../../../service/photographe.service';
import { EstradeAchille } from './estrade';

describe('EstradeAchille', () => {
  let fixture: ComponentFixture<EstradeAchille>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EstradeAchille],
      providers: [{ provide: PhotographeService, useValue: { photo: async () => null } }],
    });
    fixture = TestBed.createComponent(EstradeAchille);
    element = fixture.nativeElement;
  });

  function montrer(nomEn: string): void {
    fixture.componentRef.setInput('exercice', {
      nomEn,
      typeEquipement: 'BARRE',
      mouvement: null,
      musclePrincipal: null,
      musclesSecondaires: [],
    });
    fixture.detectChanges();
  }

  it('ne lance le mouvement que lorsqu’on le demande', () => {
    montrer('Barbell Squat');
    const agrandi = vi.fn();
    fixture.componentInstance.agrandir.subscribe(agrandi);
    expect(element.querySelector('app-scene-achille, canvas')).toBeNull();

    element.querySelector('button')!.click();

    expect(agrandi).toHaveBeenCalledOnce();
  });

  it('ne propose rien quand aucun geste ne montre l’exercice', () => {
    montrer('Unheard-of Lift');

    expect(element.querySelector('button')).toBeNull();
  });
});
