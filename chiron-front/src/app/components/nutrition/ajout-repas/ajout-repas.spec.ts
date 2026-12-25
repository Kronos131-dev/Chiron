import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { NotificationService } from '../../../service/notification.service';
import { Aliment, RepasDecrit, RepasNote } from '../../../shared/nutrition';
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
const MACROS = { kcal: 280, proteines: 6, glucides: 62, lipides: 1 };
const CONSOMMATION = {
  id: 31,
  moment: 'DEJEUNER' as const,
  aliment: RIZ,
  quantiteG: 80,
  unite: 'G' as const,
  quantite: 80,
  macros: MACROS,
  lot: null,
  lotNom: null,
  duPlanning: false,
};
const NOTE: RepasNote = {
  journee: {
    jour: '2026-12-23',
    objectif: null,
    total: MACROS,
    consommations: [CONSOMMATION],
    prevus: [],
  },
  moment: 'DEJEUNER',
  lignes: [
    {
      consommation: CONSOMMATION,
      quantiteEstimee: false,
      fourchette: null,
      cuitG: 200,
      aScanner: false,
    },
  ],
  question: null,
};

describe('AjoutRepas', () => {
  let fixture: ComponentFixture<AjoutRepas>;
  let closed: Subject<unknown>;
  const api = {
    noterRepas: vi.fn((_: RepasDecrit): Observable<RepasNote> => of(NOTE)),
  };
  const journee = { afficher: vi.fn(), annoncer: vi.fn(), aujourdhui: () => '2026-12-23' };
  const notifications = { erreur: vi.fn(), info: vi.fn() };

  const page = () => fixture.nativeElement as HTMLElement;
  const texte = () => page().textContent!.replace(/\s+/g, ' ');
  const saisie = () => page().querySelector('textarea')!;
  const toucher = (libelle: RegExp) => {
    const nom = (bouton: HTMLButtonElement) =>
      bouton.getAttribute('aria-label') ?? bouton.textContent!;
    [...page().querySelectorAll('button')].find((bouton) => libelle.test(nom(bouton)))!.click();
    fixture.detectChanges();
  };
  const ouvrir = (texte: string, photos: string[] = []) => {
    TestBed.overrideProvider(DIALOG_DATA, {
      useValue: { jour: '2026-12-23', description: { texte, photos } },
    });
    fixture = TestBed.createComponent(AjoutRepas);
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    closed = new Subject();
    TestBed.configureTestingModule({
      imports: [AjoutRepas],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: { ouvrirFeuille: vi.fn() } },
        { provide: JourneeOlympusService, useValue: journee },
        { provide: NotificationService, useValue: notifications },
        { provide: DialogRef, useValue: { close: vi.fn(), closed } },
        { provide: DIALOG_DATA, useValue: null },
      ],
    });
  });

  it('logs a described meal at once and shows what was understood', () => {
    ouvrir('200 g de riz cuit');

    expect(api.noterRepas).toHaveBeenCalledWith(
      expect.objectContaining({ texte: '200 g de riz cuit', jour: '2026-12-23', remplace: [] }),
    );
    expect(texte()).toContain('Repas enregistré');
    expect(texte()).toMatch(/Riz blanc\s*200 g cuits/);
    expect(journee.afficher).toHaveBeenCalledWith(NOTE.journee);
  });

  it('analyses the photos it was handed without another tap', () => {
    ouvrir('une petite assiette', ['data:1', 'data:2']);

    expect(api.noterRepas).toHaveBeenCalledWith(
      expect.objectContaining({ texte: 'une petite assiette', photos: ['data:1', 'data:2'] }),
    );
  });

  it('gives the text back after a failure, and resends it under the same key', () => {
    const reponse = new Subject<RepasNote>();
    api.noterRepas.mockReturnValueOnce(reponse);
    ouvrir('200 g de riz cuit');
    reponse.error(new Error('réseau'));
    fixture.detectChanges();

    expect(texte()).toContain("L'analyse n'a pas abouti");
    expect(saisie().value).toBe('200 g de riz cuit');
    toucher(/Envoyer/);

    const [premier, second] = api.noterRepas.mock.calls;
    expect(second[0].cle).toBe(premier[0].cle);
  });

  it('says when the daily allowance is spent', () => {
    api.noterRepas.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 429, statusText: 'Too Many Requests' })),
    );
    ouvrir('200 g de riz cuit');

    expect(texte()).not.toContain("L'analyse n'a pas abouti");
    expect(page().querySelector('[role="alert"]')).not.toBeNull();
  });

  it('asks for more detail when nothing was recognised', () => {
    const reponse = new Subject<RepasNote>();
    api.noterRepas.mockReturnValueOnce(reponse);
    ouvrir('un truc bizarre et bon');
    reponse.next({ ...NOTE, lignes: [] });
    fixture.detectChanges();

    expect(texte()).toContain('Aucun aliment reconnu');
    expect(saisie().value).toBe('un truc bizarre et bon');
  });

  it('announces the meal when the sheet was closed before the answer', () => {
    const reponse = new Subject<RepasNote>();
    api.noterRepas.mockReturnValueOnce(reponse);
    ouvrir('200 g de riz cuit');
    closed.next(undefined);
    fixture.destroy();
    reponse.next(NOTE);

    expect(journee.annoncer).toHaveBeenCalledWith({ journee: NOTE.journee, ajoutees: [31] });
  });
});
