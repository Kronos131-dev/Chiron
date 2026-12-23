import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { NotificationService } from '../../service/notification.service';
import { Journee, RepasPrevu } from '../../shared/nutrition';
import { jourIso } from '../../util/dates';
import { Nutrition } from './nutrition';

const JOUR = jourIso(new Date());
const MACROS = { kcal: 459, proteines: 28, glucides: 77, lipides: 4 };
const PREVU: RepasPrevu = {
  id: 3,
  jourSemaine: 'MONDAY',
  moment: 'DEJEUNER',
  nom: 'Bol poulet riz',
  aliment: null,
  recetteId: 8,
  quantiteG: null,
  unite: null,
  quantite: 2,
  macros: MACROS,
};
const VIDE: Journee = {
  jour: JOUR,
  objectif: { kcal: 2000, proteines: 120, glucides: 220, lipides: 70 },
  total: { kcal: 0, proteines: 0, glucides: 0, lipides: 0 },
  consommations: [],
  prevus: [PREVU],
};

describe('Nutrition', () => {
  let fixture: ComponentFixture<Nutrition>;
  const succes = vi.fn();
  const api = {
    getJournee: vi.fn(() => of(VIDE)),
    getBilans: vi.fn(() => of([{ jour: JOUR, total: null, objectif: null }])),
    getDepenses: vi.fn(() =>
      of([{ jour: JOUR, totales: 1870, actives: 540, releveA: `${JOUR}T14:30:00` }]),
    ),
    getImportOlympus: vi.fn(() => of({ disponible: false, pseudo: null, importeLe: null })),
    importerOlympus: vi.fn(() => of({ disponible: false, pseudo: 'danae', importeLe: JOUR })),
    ajouterRepas: vi.fn(() =>
      of({ journee: { ...VIDE, total: MACROS, prevus: [] }, ajoutees: [41, 42] }),
    ),
    supprimerConsommations: vi.fn(() => of(VIDE)),
  };
  const texte = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [Nutrition],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: {} },
        { provide: NotificationService, useValue: { succes, erreur: vi.fn(), info: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(Nutrition);
  });

  const validerLePrevu = () => {
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[aria-label*="Bol poulet riz"]')!
      .click();
    fixture.detectChanges();
  };

  it('montre les calories brûlées du jour affiché', () => {
    fixture.detectChanges();

    expect(texte()).toContain('brûlées à 14:30');
  });

  it('valide un repas prévu avec sa recette et ses portions', () => {
    fixture.detectChanges();
    validerLePrevu();

    expect(api.ajouterRepas).toHaveBeenCalledWith(
      expect.objectContaining({ repasPrevuId: 3, recetteId: 8, portions: 2 }),
    );
    expect(texte()).not.toContain('Bol poulet riz');
  });

  it("annule exactement les lignes qu'il vient d'ajouter", () => {
    fixture.detectChanges();
    validerLePrevu();
    succes.mock.calls[0][1].executer();
    fixture.detectChanges();

    expect(api.supprimerConsommations).toHaveBeenCalledWith(JOUR, [41, 42]);
    expect(texte()).toContain('Bol poulet riz');
  });

  it("reprend l'historique Olympus une seule fois, quand il est disponible", () => {
    api.getImportOlympus.mockReturnValueOnce(
      of({ disponible: true, pseudo: 'danae' as never, importeLe: null }),
    );
    fixture.detectChanges();

    expect(api.importerOlympus).toHaveBeenCalledTimes(1);
    expect(api.getJournee).toHaveBeenCalledTimes(2);
  });
});
