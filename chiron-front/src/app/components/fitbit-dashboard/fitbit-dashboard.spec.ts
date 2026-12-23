import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChironApi, DepenseJour, FitbitDashboard as Tableau } from '../../service/chiron-api';
import { BilanDuJour } from '../../shared/nutrition';
import { decalerLeJour, jourIso } from '../../util/dates';
import { FitbitDashboard } from './fitbit-dashboard';

const JOUR = jourIso(new Date());
const ilYA = (jours: number) => decalerLeJour(JOUR, -jours);
const depense = (jour: string, totales: number): DepenseJour => ({
  jour,
  totales,
  actives: 600,
  releveA: `${jour}T14:30:00`,
});
const bilan = (jour: string, kcal: number): BilanDuJour => ({
  jour,
  objectif: null,
  total: { kcal, proteines: 0, glucides: 0, lipides: 0 },
});
const TABLEAU: Tableau = {
  linked: true,
  needsReconnect: false,
  dataAvailable: true,
  stepsToday: 8500,
  activeMinutesToday: null,
  distanceTodayKm: null,
  caloriesToday: null,
  sleepHoursLastNight: 7.4,
  restingHeartRate: 54,
  days: [{ date: JOUR, steps: 8500, sleepHours: 7.4 }],
};

describe('Santé', () => {
  let fixture: ComponentFixture<FitbitDashboard>;

  function ouvrir(tableau: Tableau, depenses: DepenseJour[], bilans: BilanDuJour[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [FitbitDashboard],
      providers: [
        provideRouter([]),
        {
          provide: ChironApi,
          useValue: {
            getFitbitDashboard: () => of(tableau),
            getDepenses: () => of(depenses),
            getBilans: () => of(bilans),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(FitbitDashboard);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const texte = (element: HTMLElement) => element.textContent!.replace(/\s+/g, ' ');

  beforeEach(() => localStorage.setItem('chiron_lang', 'fr'));

  it('compare les calories brûlées et mangées, et change de jour au toucher', () => {
    const element = ouvrir(
      TABLEAU,
      [depense(ilYA(1), 2700), depense(JOUR, 1500)],
      [bilan(ilYA(1), 2200), bilan(JOUR, 900)],
    );
    expect(texte(element)).toContain('1 500');
    expect(texte(element)).toContain('14:30');

    element.querySelectorAll<HTMLButtonElement>('app-barres-semaine button')[5].click();
    fixture.detectChanges();
    expect(texte(element)).toContain('2 700');
    expect(texte(element)).not.toContain('14:30');
  });

  it("laisse la journée en cours hors de l'écart moyen", () => {
    const element = ouvrir(
      TABLEAU,
      [depense(ilYA(2), 2600), depense(ilYA(1), 2800), depense(JOUR, 9000)],
      [bilan(ilYA(2), 2300), bilan(ilYA(1), 2300), bilan(JOUR, 100)],
    );

    expect(texte(element)).toContain('tu brûles 400 kcal de plus');
  });

  it('propose de relier Fitbit et ne montre aucun chiffre inventé', () => {
    const element = ouvrir({ ...TABLEAU, linked: false, dataAvailable: false }, [], []);

    expect(element.querySelector('a[href="/settings"]')).toBeTruthy();
    expect(element.querySelector('#titre-energie')).toBeNull();
  });
});
