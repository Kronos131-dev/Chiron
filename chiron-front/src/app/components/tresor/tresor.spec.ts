import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Tresor } from './tresor';
import { ChironApi } from '../../service/chiron-api';
import { AuthService } from '../../service/auth.service';

describe('Tresor', () => {
  let component: Tresor;
  let fixture: ComponentFixture<Tresor>;
  let chironApi: { addPerformanceRecord: ReturnType<typeof vi.fn> } & Record<string, any>;

  const course5km = {
    exerciseType: 'COURSE_5KM',
    nom: '5 km',
    distanceKm: 5,
    tempsSecondes: 1500,
    ratioPerformance: 12,
    tierLevel: 4,
    seuils: [8.0, 9.5, 11.0, 12.5, 14.0, 16.0, 18.0],
  };

  const squat = {
    exerciseType: 'SQUAT',
    nom: 'Squat',
    poids: 100,
    nombreReps: 5,
    rm1Estime: 112.5,
    ratioPerformance: 77.57,
    tierLevel: 4,
    seuils: [52.4, 63.4, 71.7, 82.7, 93.8, 104.8, 115.8],
  };

  beforeEach(async () => {
    chironApi = {
      getPerformanceSummary: vi
        .fn()
        .mockReturnValue(of({ poidsCorps: 80, sexe: 'HOMME', exercises: [course5km, squat] })),
      addPerformanceRecord: vi.fn().mockReturnValue(of({ exercises: [] })),
      updateBodyweight: vi.fn().mockReturnValue(of({})),
    };

    await TestBed.configureTestingModule({
      imports: [Tresor],
      providers: [
        { provide: ChironApi, useValue: chironApi },
        { provide: AuthService, useValue: { getUsername: vi.fn().mockReturnValue('alice') } },
        { provide: Router, useValue: { navigateByUrl: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({})),
            snapshot: { paramMap: convertToParamMap({}) },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tresor);
    component = fixture.componentInstance;
    component.ngOnInit();
  });

  it('reconnaît les deux épreuves de course', () => {
    expect(component.isCourse('COURSE_5KM')).toBe(true);
    expect(component.isCourse('COURSE_10KM')).toBe(true);
    expect(component.isCourse('SQUAT')).toBe(false);
  });

  it('ouvre le chrono existant sur les molettes minutes et secondes', () => {
    component.openModal({ ...course5km, tempsSecondes: 1523 });

    expect(component.minutesDrum.value()).toBe(25);
    expect(component.secondesDrum.value()).toBe(23);
    expect(component.tempsSaisiSecondes()).toBe(1523);
  });

  it('calcule la vitesse et le palier depuis le chrono saisi', () => {
    component.openModal(course5km);
    component.minutesDrum.set(25);
    component.secondesDrum.set(0);

    expect(component.previewVitesse()).toBe(12);
    expect(component.previewAllure()).toBe('5:00');
    expect(component.previewTier().name).toBe('Myrmidon');
  });

  it('calcule en direct le 1RM hybride, le score DOTS et le palier', () => {
    component.openModal(squat);
    component.poidsDrum.set(100);
    component.repsDrum.set(5);

    expect(component.preview1RM()).toBe(112.5);
    expect(component.previewRatio()).toBeCloseTo(77.57, 1);
    expect(component.previewTier().name).toBe('Myrmidon');
  });

  it('envoie un chrono, jamais une charge, pour une course', () => {
    component.openModal(course5km);
    component.minutesDrum.set(24);
    component.secondesDrum.set(30);

    component.submitRecord();

    expect(chironApi.addPerformanceRecord).toHaveBeenCalledWith('alice', {
      exerciseType: 'COURSE_5KM',
      tempsSecondes: 1470,
    });
  });

  it('envoie une charge et des reps pour un exercice de barre', () => {
    component.openModal(squat);
    component.poidsDrum.set(120);
    component.repsDrum.set(3);

    component.submitRecord();

    expect(chironApi.addPerformanceRecord).toHaveBeenCalledWith('alice', {
      exerciseType: 'SQUAT',
      poids: 120,
      nombreReps: 3,
    });
  });

  it('exprime en secondes à gagner ce qui manque au palier suivant', () => {
    const progress = component.getProgress(course5km);

    expect(progress?.nextTier).toBe('Spartiate');
    expect(progress?.manque).toBe('−1:00');
  });

  it("exprime en kg de 1RM ce qui manque au palier suivant d'une barre", () => {
    const progress = component.getProgress(squat);

    expect(progress?.nextTier).toBe('Spartiate');
    expect(progress?.manque).toBe('+7.5 kg');
  });
});
