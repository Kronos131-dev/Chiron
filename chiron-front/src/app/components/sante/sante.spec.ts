import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, SanteJour, SanteResume } from '../../service/chiron-api';
import { decalerLeJour, jourIso } from '../../util/dates';
import { Sante } from './sante';

const JOUR = jourIso(new Date());
const RESUME = { linked: true, needsReconnect: false } as SanteResume;
const mesures = (date: string, pas: number, fcRepos: number) =>
  ({ date, pas, fcRepos }) as SanteJour;

describe('Santé', () => {
  let fixture: ComponentFixture<Sante>;
  const enregistrer = vi.fn(() => of([]));

  function ouvrir(remplacements: Record<string, unknown> = {}): HTMLElement {
    TestBed.configureTestingModule({
      imports: [Sante],
      providers: [
        provideRouter([]),
        {
          provide: ChironApi,
          useValue: {
            getSanteResume: () => of(RESUME),
            getSanteJours: () =>
              of([mesures(decalerLeJour(JOUR, -1), 6200, 55), mesures(JOUR, 8500, 52)]),
            getSanteSommeil: () => of([]),
            getActivites: () => of([]),
            getSantePreparations: () => of([]),
            getSanteSyncEtat: () => of([]),
            getSanteDisposition: () => of([]),
            enregistrerSanteDisposition: enregistrer,
            ...remplacements,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(Sante);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const texte = (element: HTMLElement) => element.textContent!.replace(/\s+/g, ' ');
  const cartes = (element: HTMLElement) =>
    [...element.querySelectorAll('ul h3')].map((titre) => titre.textContent!.trim());

  function toucher(element: HTMLElement, nom: string): void {
    const bouton = [...element.querySelectorAll('button')].find(
      (candidat) =>
        candidat.textContent!.trim() === nom || candidat.getAttribute('aria-label') === nom,
    );
    bouton!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    enregistrer.mockClear();
  });

  it('ne montre que les cartes qui ont des mesures, et change de jour', () => {
    const element = ouvrir();
    expect(cartes(element)).toEqual(['Cœur au repos', 'Pas']);
    expect(texte(element)).toContain('8 500');

    toucher(element, 'Jour précédent');
    expect(texte(element)).toContain('Hier');
    expect(texte(element)).toContain('6 200');
  });

  it('déplace, masque et enregistre la disposition', () => {
    const element = ouvrir();
    toucher(element, 'Modifier');
    toucher(element, 'Avancer Pas');
    expect(cartes(element)).toEqual(['Pas', 'Cœur au repos']);

    toucher(element, 'Masquer Pas');
    expect(cartes(element)).toEqual(['Cœur au repos']);
    expect(enregistrer).toHaveBeenCalledTimes(2);
    expect(enregistrer).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ cle: 'pas', visible: false })]),
    );
  });

  it("interdit de modifier une disposition qui n'a pas pu être lue", () => {
    const element = ouvrir({ getSanteDisposition: () => throwError(() => new Error()) });

    expect(cartes(element)).toHaveLength(2);
    expect(texte(element)).not.toContain('Modifier');
  });

  it('propose de relier Fitbit sans inventer de chiffre', () => {
    const element = ouvrir({
      getSanteResume: () => of({ ...RESUME, linked: false }),
      getSanteJours: () => of([]),
    });

    expect(element.querySelector('a[href="/settings"]')).toBeTruthy();
    expect(element.querySelector('app-cadran')).toBeNull();
  });

  it('garde les mesures visibles quand la connexion a expiré', () => {
    const element = ouvrir({ getSanteResume: () => of({ ...RESUME, needsReconnect: true }) });

    expect(element.querySelector('a[href="/settings"]')).toBeTruthy();
    expect(cartes(element)).toHaveLength(2);
    expect(texte(element)).not.toContain('Synchroniser');
  });
});
