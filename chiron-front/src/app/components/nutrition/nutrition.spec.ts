import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { NotificationService } from '../../service/notification.service';
import { Consommation, Journee, RepasPrevu } from '../../shared/nutrition';
import { jourIso } from '../../util/dates';
import { Nutrition } from './nutrition';

const JOUR = jourIso(new Date());
const MACROS = { kcal: 459, proteines: 28, glucides: 77, lipides: 4 };
const VIDE: Journee = {
  jour: JOUR,
  objectif: { kcal: 2000, proteines: 120, glucides: 220, lipides: 70 },
  total: { kcal: 0, proteines: 0, glucides: 0, lipides: 0 },
  consommations: [],
  prevus: [],
};
const PREVUS = [
  { id: 3, nom: 'Déjeuner', macros: MACROS },
  { id: 7, nom: 'Riz œufs', macros: MACROS },
] as RepasPrevu[];
const ligne = (id: number, duPlanning = false): Consommation => ({
  id,
  moment: 'DEJEUNER',
  aliment: {
    ...MACROS,
    id,
    nom: `Aliment ${id}`,
    source: 'CIQUAL',
    personnel: false,
    portionG: null,
  },
  quantiteG: 100,
  unite: 'G',
  quantite: 100,
  macros: MACROS,
  lot: 'lot-1',
  lotNom: 'Shaker',
  duPlanning,
});

describe('Nutrition', () => {
  let fixture: ComponentFixture<Nutrition>;
  const api = {
    getJournee: vi.fn(() => of(VIDE)),
    getBilans: vi.fn(() => of([{ jour: JOUR, total: null, objectif: null }])),
    getDepenses: vi.fn(() =>
      of([{ jour: JOUR, totales: 1870, actives: 540, releveA: `${JOUR}T14:30:00` }]),
    ),
    getImportOlympus: vi.fn(() => of({ disponible: false, pseudo: null, importeLe: null })),
    supprimerConsommations: vi.fn(() => of(VIDE)),
    noterLesPrevus: vi.fn(() => of({ journee: VIDE, ajoutees: [1, 2] })),
    importerOlympus: vi.fn(() => of({ disponible: false, pseudo: 'danae', importeLe: JOUR })),
  };
  const toucher = (libelle: RegExp) => {
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((bouton) => libelle.test(bouton.textContent!))!
      .click();
    fixture.detectChanges();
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
        {
          provide: NotificationService,
          useValue: { succes: vi.fn(), erreur: vi.fn(), info: vi.fn() },
        },
      ],
    });
    fixture = TestBed.createComponent(Nutrition);
  });

  it('montre les calories brûlées du jour affiché', () => {
    fixture.detectChanges();

    expect(texte()).toContain('brûlées à 14:30');
  });

  it('montre un repas mangé sous son nom et le retire en entier', () => {
    api.getJournee.mockReturnValueOnce(of({ ...VIDE, consommations: [ligne(1), ligne(2)] }));
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('summary')).toHaveLength(1);
    expect(page.querySelector('summary')!.textContent).toContain('Shaker');
    expect(page.querySelector('summary')!.textContent).toContain('918');
    toucher(/Retirer ce repas/);

    expect(api.supprimerConsommations).toHaveBeenCalledWith(JOUR, [1, 2]);
  });

  it('note toute la journée comme prévu, avec un seul bouton', () => {
    api.getJournee.mockReturnValueOnce(of({ ...VIDE, prevus: PREVUS }));
    fixture.detectChanges();

    expect(texte()).toContain('Si tu ne notes rien, ton planning comptera comme mangé.');
    expect(texte()).not.toContain('Reprendre les repas de la veille');
    toucher(/Tout comme prévu, 918\skcal/);

    expect(api.noterLesPrevus).toHaveBeenCalledWith(JOUR, expect.any(String), [3, 7]);
  });

  it('dit quand le planning a compté comme mangé, et retire ces lignes', () => {
    api.getJournee.mockReturnValueOnce(
      of({ ...VIDE, consommations: [ligne(1, true), ligne(2, true), ligne(3)] }),
    );
    fixture.detectChanges();

    expect(texte()).toContain("Rien n'était noté");
    toucher(/Ce n'était pas ça/);

    expect(api.supprimerConsommations).toHaveBeenCalledWith(JOUR, [1, 2]);
    expect(texte()).not.toContain("Rien n'était noté");
  });

  it('renvoie l ancien raccourci d ajout vers la page des repas', () => {
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentRef.setInput('ajout', '1');
    fixture.detectChanges();

    expect(naviguer).toHaveBeenCalledWith(
      ['/nutrition/repas'],
      expect.objectContaining({ replaceUrl: true }),
    );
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
