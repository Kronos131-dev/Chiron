import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { Aliment, LigneAnalysee } from '../../../shared/nutrition';
import { Scanner } from '../scanner/scanner';
import { EditionRecette } from './edition-recette';

const RIZ: Aliment = {
  id: 248,
  nom: 'Riz blanc, cru',
  source: 'CIQUAL',
  personnel: false,
  portionG: null,
  kcal: 350,
  proteines: 7,
  glucides: 77,
  lipides: 1,
};
const ANALYSE: LigneAnalysee[] = [
  {
    nom: 'Riz',
    quantiteG: 80,
    unite: null,
    quantite: null,
    quantiteEstimee: true,
    fourchette: { minG: 60, maxG: 110 },
    cuitG: 200,
    aScanner: false,
    valeursLues: false,
    aliment: RIZ,
    estimation: null,
  },
  {
    nom: 'Yaourt grec',
    quantiteG: 150,
    unite: null,
    quantite: null,
    quantiteEstimee: false,
    fourchette: null,
    cuitG: null,
    aScanner: true,
    valeursLues: false,
    aliment: null,
    estimation: { kcal: 97, proteines: 9, glucides: 4, lipides: 5 },
  },
];

const SKYR: Aliment = { ...RIZ, id: 512, nom: 'Skyr nature', source: 'OPEN_FOOD_FACTS' };

describe('EditionRecette', () => {
  let fixture: ComponentFixture<EditionRecette>;
  const fermer = vi.fn();
  const ouvrirFeuille = vi.fn(() => ({ closed: of(SKYR) }));
  const api = {
    chercherAliments: vi.fn(() => of([])),
    analyserRepas: vi.fn(() => of(ANALYSE)),
    creerAliment: vi.fn(() => of({ ...RIZ, id: 900, nom: 'Yaourt grec' })),
    enregistrerRecette: vi.fn(() => of({})),
  };
  const page = () => fixture.nativeElement as HTMLElement;
  const toucher = (libelle: RegExp) => {
    const boutons = [...page().querySelectorAll('button')];
    boutons.find((bouton) => libelle.test(bouton.textContent!))!.click();
    fixture.detectChanges();
  };
  const ecrire = (champ: HTMLInputElement | HTMLTextAreaElement, valeur: string) => {
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const analyser = () => {
    toucher(/Décrire à l'IA/);
    ecrire(page().querySelector('textarea')!, 'du riz et un yaourt grec de 150 g');
    page().querySelector<HTMLButtonElement>('button[aria-label="Envoyer"]')!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [EditionRecette],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: { ouvrirFeuille } },
        { provide: DialogRef, useValue: { close: fermer } },
        { provide: DIALOG_DATA, useValue: null },
      ],
    });
    fixture = TestBed.createComponent(EditionRecette);
    fixture.detectChanges();
    ecrire(page().querySelector<HTMLInputElement>('input[type="text"]')!, 'Bol du soir');
  });

  it('ajoute un ingrédient scanné', () => {
    toucher(/^\s*Scanner\s*$/);
    toucher(/^\s*Enregistrer/);

    expect(ouvrirFeuille).toHaveBeenCalledWith(Scanner);
    expect(api.enregistrerRecette).toHaveBeenCalledWith(
      expect.objectContaining({
        nom: 'Bol du soir',
        ingredients: [expect.objectContaining({ alimentId: 512 })],
      }),
      undefined,
    );
  });

  it("crée l'ingrédient estimé par l'IA avant d'enregistrer", () => {
    analyser();
    toucher(/^\s*Enregistrer/);

    expect(api.creerAliment).toHaveBeenCalledTimes(1);
    expect(api.enregistrerRecette).toHaveBeenCalledWith(
      expect.objectContaining({
        ingredients: [
          expect.objectContaining({ alimentId: 248, quantiteG: 80 }),
          expect.objectContaining({ alimentId: 900, quantiteG: 150 }),
        ],
      }),
      undefined,
    );
    expect(fermer).toHaveBeenCalledWith(true);
  });

  it("remplace l'estimation par les valeurs du produit scanné", () => {
    analyser();
    toucher(/Scanner pour les vraies valeurs/);
    toucher(/^\s*Enregistrer/);

    expect(api.creerAliment).not.toHaveBeenCalled();
    expect(api.enregistrerRecette).toHaveBeenCalledWith(
      expect.objectContaining({
        ingredients: [
          expect.objectContaining({ alimentId: 248 }),
          expect.objectContaining({ alimentId: 512, quantiteG: 150 }),
        ],
      }),
      undefined,
    );
  });

  it("ne mélange pas la recherche d'un aliment et la description à l'IA", () => {
    expect(page().querySelector('textarea')).toBeNull();
    expect(page().querySelector<HTMLInputElement>('input[type="search"]')!.placeholder).toBe(
      'Riz, poulet, banane…',
    );
    toucher(/Décrire à l'IA/);
    expect(page().querySelector('textarea')!.placeholder).toContain('200 g de poulet');
  });

  it('ramène une ancienne recette de plusieurs portions à un seul repas', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [EditionRecette],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: { ouvrirFeuille } },
        { provide: DialogRef, useValue: { close: fermer } },
        {
          provide: DIALOG_DATA,
          useValue: {
            id: 8,
            nom: 'Riz',
            portions: 4,
            ingredients: [{ aliment: RIZ, quantiteG: 320, unite: 'G', quantite: 320 }],
          },
        },
      ],
    });
    fixture = TestBed.createComponent(EditionRecette);
    fixture.detectChanges();
    expect(page().textContent).toContain('280 kcal');
    toucher(/^\s*Enregistrer/);

    expect(api.enregistrerRecette).toHaveBeenCalledWith(
      { nom: 'Riz', portions: 1, ingredients: [expect.objectContaining({ quantiteG: 80 })] },
      8,
    );
  });
});
