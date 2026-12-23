import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { Aliment, LigneAnalysee } from '../../../shared/nutrition';
import { AjoutRepas } from './ajout-repas';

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
    quantiteEstimee: true,
    aScanner: false,
    aliment: RIZ,
    estimation: null,
  },
  {
    nom: 'Yaourt grec',
    quantiteG: 150,
    quantiteEstimee: false,
    aScanner: true,
    aliment: null,
    estimation: { kcal: 97, proteines: 9, glucides: 4, lipides: 5 },
  },
];

describe('AjoutRepas', () => {
  let fixture: ComponentFixture<AjoutRepas>;
  const fermer = vi.fn();
  const api = {
    getRecettes: vi.fn(() => of([])),
    getAlimentsRecents: vi.fn(() => of([])),
    chercherAliments: vi.fn(() => of([RIZ])),
    analyserRepas: vi.fn((): Observable<LigneAnalysee[]> => of(ANALYSE)),
    creerAliment: vi.fn(() => of({ ...RIZ, id: 900, nom: 'Yaourt grec' })),
    ajouterRepas: vi.fn((): Observable<unknown> => of({ journee: {}, ajoutees: [1, 2] })),
  };

  const texte = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
  const toucher = (libelle: RegExp) => {
    const boutons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    boutons.find((bouton) => libelle.test(bouton.textContent!))!.click();
    fixture.detectChanges();
  };
  const analyser = () => {
    const saisie = (fixture.nativeElement as HTMLElement).querySelector('textarea')!;
    saisie.value = 'du riz et un yaourt grec de 150 g';
    saisie.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    toucher(/Reconnaître/);
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [AjoutRepas],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: { ouvrirFeuille: vi.fn() } },
        { provide: DialogRef, useValue: { close: fermer } },
        { provide: DIALOG_DATA, useValue: { jour: '2026-12-23', moment: 'DEJEUNER' } },
      ],
    });
    fixture = TestBed.createComponent(AjoutRepas);
    fixture.detectChanges();
  });

  it("signale la quantité devinée et propose de scanner l'aliment estimé", () => {
    analyser();

    expect(texte()).toContain('Quantité à vérifier');
    expect(texte()).toContain('Scanner pour les vraies valeurs');
  });

  it("crée l'aliment estimé avant d'enregistrer le repas entier", () => {
    analyser();
    toucher(/Enregistrer/);

    expect(api.creerAliment).toHaveBeenCalledWith(
      expect.objectContaining({ nom: 'Yaourt grec', estime: true }),
    );
    expect(api.ajouterRepas).toHaveBeenCalledWith(
      expect.objectContaining({
        jour: '2026-12-23',
        moment: 'DEJEUNER',
        lignes: [
          expect.objectContaining({ alimentId: 248, quantiteG: 80 }),
          expect.objectContaining({ alimentId: 900, quantiteG: 150 }),
        ],
      }),
    );
    expect(fermer).toHaveBeenCalled();
  });

  it("garde la même clé et l'aliment déjà créé quand l'envoi est retenté", () => {
    api.ajouterRepas.mockReturnValueOnce(throwError(() => new Error('réseau')));
    analyser();
    toucher(/Enregistrer/);
    expect(texte()).toContain("L'enregistrement n'a pas abouti");
    toucher(/Enregistrer/);

    const [premier, second] = api.ajouterRepas.mock.calls as unknown as [{ cle: string }][];
    expect(second[0].cle).toBe(premier[0].cle);
    expect(api.creerAliment).toHaveBeenCalledTimes(1);
  });

  it("laisse le texte en place quand l'analyse échoue", () => {
    api.analyserRepas.mockReturnValueOnce(throwError(() => new Error('503')));
    analyser();

    expect(texte()).toContain("L'analyse n'a pas abouti");
    expect((fixture.nativeElement as HTMLElement).querySelector('textarea')!.value).toContain(
      'riz',
    );
  });
});
