import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { NotificationService } from '../../../service/notification.service';
import { Aliment, Consommation, Journee, Recette, RepasPrevu } from '../../../shared/nutrition';
import { decalerLeJour, jourIso } from '../../../util/dates';
import { AjoutProduit } from '../ajout-produit/ajout-produit';
import { AjoutRepas } from '../ajout-repas/ajout-repas';
import { EditionRecette } from '../edition-recette/edition-recette';
import { RestePrevu } from '../reste-prevu/reste-prevu';
import { Scanner } from '../scanner/scanner';
import { Repas } from './repas';

const JOUR = jourIso(new Date());
const MACROS = { kcal: 320, proteines: 30, glucides: 40, lipides: 5 };
const recette = (id: number, nom: string): Recette => ({
  id,
  nom,
  portions: 1,
  parPortion: MACROS,
  ingredients: [],
});
const MES_REPAS = [
  'Shaker',
  'Petit-déj céréales',
  'Petit-déj pancakes',
  'Bol poulet',
  'Pâtes',
  'Omelette',
  'Tacos',
  'Salade',
  'Riz thon',
].map((nom, rang) => recette(rang + 1, nom));
const PREVU = { id: 3, nom: 'Bol poulet', recetteId: 4, macros: MACROS } as RepasPrevu;
const PREVU_SKYR = { id: 7, nom: 'Skyr', recetteId: null, macros: MACROS } as RepasPrevu;
const SHAKER_BU = { id: 41, lot: 'a', lotNom: 'Shaker', macros: MACROS } as Consommation;
const SKYR = { id: 90, nom: 'Skyr nature' } as Aliment;
const VIDE: Journee = {
  jour: JOUR,
  objectif: null,
  total: MACROS,
  consommations: [],
  prevus: [PREVU],
};

describe('Repas', () => {
  let fixture: ComponentFixture<Repas>;
  const succes = vi.fn();
  const ouvrirFeuille = vi.fn((): { closed: Observable<unknown> } => ({ closed: of(undefined) }));
  const api = {
    getRecettes: vi.fn(() => of(MES_REPAS)),
    getJournee: vi.fn(() => of(VIDE)),
    getBilans: vi.fn(() => of([])),
    ajouterRepas: vi.fn(() =>
      of({ journee: { ...VIDE, consommations: [SHAKER_BU], prevus: [] }, ajoutees: [41] }),
    ),
    noterLesPrevus: vi.fn(() =>
      of({ journee: { ...VIDE, consommations: [SHAKER_BU], prevus: [] }, ajoutees: [41] }),
    ),
    supprimerConsommations: vi.fn(() => of(VIDE)),
  };
  const page = () => fixture.nativeElement as HTMLElement;
  const nomDe = (bouton: HTMLElement) =>
    (bouton.ariaLabel ?? bouton.textContent!).trim().replace(/\s/g, ' ');
  const cartes = () =>
    [...page().querySelectorAll('button')]
      .map(nomDe)
      .filter((nom) => /^(Ajouter à ta journée|Marquer comme mangé)/.test(nom));
  const afficher = (journee: Journee) => {
    TestBed.inject(JourneeOlympusService).afficher(journee);
    fixture.detectChanges();
  };
  const toucher = (libelle: string) => {
    [...page().querySelectorAll('button')].find((bouton) => nomDe(bouton) === libelle)!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [Repas],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: { ouvrirFeuille } },
        { provide: NotificationService, useValue: { succes, erreur: vi.fn(), info: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(Repas);
    fixture.detectChanges();
  });

  it('ajoute un repas en un toucher, le compte et permet d annuler', () => {
    toucher('Ajouter à ta journée : Shaker');

    expect(api.ajouterRepas).toHaveBeenCalledWith(
      expect.objectContaining({ jour: JOUR, recetteId: 1, portions: 1 }),
    );
    expect(page().textContent).toContain('× 1');
    (succes.mock.calls[0][1] as { executer: () => void }).executer();
    expect(api.supprimerConsommations).toHaveBeenCalledWith(JOUR, [41]);
  });

  it('ajoute au jour choisi', () => {
    const veille = decalerLeJour(JOUR, -1);
    TestBed.inject(JourneeOlympusService).allerAu(veille);
    toucher('Ajouter à ta journée : Shaker');

    expect(api.ajouterRepas).toHaveBeenCalledWith(expect.objectContaining({ jour: veille }));
  });

  it('retrouve un repas parmi beaucoup, sans se soucier des accents', () => {
    const champ = page().querySelector<HTMLInputElement>('input[type="search"]')!;
    champ.value = 'petit-dej';
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(page().querySelectorAll('button[aria-label^="Ajouter à ta journée"]')).toHaveLength(2);
  });

  it('valide un repas prévu', () => {
    toucher('Marquer comme mangé : Bol poulet');

    expect(api.ajouterRepas).toHaveBeenCalledWith(expect.objectContaining({ repasPrevuId: 3 }));
    expect(page().textContent).not.toContain('Prévus');
  });

  it('note toute une journée vide comme prévu', () => {
    afficher({ ...VIDE, prevus: [PREVU, PREVU_SKYR] });
    toucher('Tout comme prévu, 640 kcal');

    expect(api.noterLesPrevus).toHaveBeenCalledWith(JOUR, expect.any(String), [3, 7]);
    expect(page().textContent).not.toContain('Prévus');
    expect(succes).toHaveBeenCalled();
  });

  it('laisse choisir le reste quand la journée est entamée', () => {
    const ajoute = { journee: { ...VIDE, prevus: [PREVU_SKYR] }, ajoutees: [52] };
    ouvrirFeuille.mockReturnValueOnce({ closed: of(ajoute) });
    afficher({ ...VIDE, consommations: [SHAKER_BU], prevus: [PREVU, PREVU_SKYR] });
    toucher('Le reste comme prévu');

    expect(ouvrirFeuille).toHaveBeenCalledWith(RestePrevu, {
      jour: JOUR,
      prevus: [PREVU, PREVU_SKYR],
    });
    expect(api.noterLesPrevus).not.toHaveBeenCalled();
    expect(succes).toHaveBeenCalled();
  });

  it('ne montre un repas prévu qu une fois, et le retrouve à la recherche', () => {
    expect(cartes().filter((nom) => nom.endsWith('Bol poulet'))).toHaveLength(1);
    const champ = page().querySelector<HTMLInputElement>('input[type="search"]')!;
    champ.value = 'bol';
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(cartes()).toContain('Ajouter à ta journée : Bol poulet');
  });

  it('propose aussi ce qui était prévu un jour passé', () => {
    const veille = decalerLeJour(JOUR, -1);
    api.getJournee.mockReturnValueOnce(of({ ...VIDE, jour: veille }));
    TestBed.inject(JourneeOlympusService).allerAu(veille);
    fixture.detectChanges();

    expect(page().textContent).toContain('Prévus ce jour-là');
  });

  it('confie à la feuille un repas décrit, pour le jour choisi', () => {
    toucher('Écrire');
    const champ = page().querySelector('textarea')!;
    champ.value = '200 g de riz et 2 œufs';
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    toucher('Envoyer');

    expect(ouvrirFeuille).toHaveBeenCalledWith(AjoutRepas, {
      jour: JOUR,
      description: { texte: '200 g de riz et 2 œufs', photos: [] },
    });
  });

  it('ajoute un produit scanné au jour choisi, et permet d annuler', () => {
    const veille = decalerLeJour(JOUR, -1);
    TestBed.inject(JourneeOlympusService).allerAu(veille);
    const ajoute = { journee: { ...VIDE, jour: veille }, ajoutees: [52] };
    ouvrirFeuille.mockReturnValueOnce({ closed: of(SKYR) });
    ouvrirFeuille.mockReturnValueOnce({ closed: of(ajoute) });
    toucher('Scanner un code-barres');

    expect(ouvrirFeuille).toHaveBeenNthCalledWith(1, Scanner);
    expect(ouvrirFeuille).toHaveBeenNthCalledWith(2, AjoutProduit, {
      jour: veille,
      aliment: SKYR,
    });
    (succes.mock.calls[0][1] as { executer: () => void }).executer();
    expect(api.supprimerConsommations).toHaveBeenCalledWith(veille, [52]);
  });

  it('n ajoute rien quand le scan est refermé', () => {
    toucher('Scanner un code-barres');

    expect(ouvrirFeuille).toHaveBeenCalledOnce();
    expect(succes).not.toHaveBeenCalled();
  });

  it('ouvre un repas pour le modifier', () => {
    toucher('Modifier : Shaker');

    expect(ouvrirFeuille).toHaveBeenCalledWith(EditionRecette, MES_REPAS[0]);
  });
});
