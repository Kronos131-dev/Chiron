import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import {
  Aliment,
  Consommation,
  Journee,
  LigneNotee,
  LigneRepas,
  MomentRepas,
  QuestionRepas,
  RepasDecrit,
  RepasNote,
  macrosPour,
} from '../../../shared/nutrition';
import { RecapRepas } from './recap-repas';

const JOUR = '2026-12-24';
const aliment = (id: number, nom: string, kcal: number): Aliment => ({
  id,
  nom,
  source: 'CIQUAL',
  personnel: false,
  portionG: null,
  kcal,
  proteines: 10,
  glucides: 10,
  lipides: 1,
});
const RIZ = aliment(1, 'Riz blanc, cru', 350);
const POULET = aliment(2, 'Poulet, filet sans peau cru', 110);
const HUILE = aliment(3, "Huile d'olive", 900);

const consommation = (id: number, mange: Aliment, quantiteG: number): Consommation => ({
  id,
  moment: 'DINER',
  aliment: mange,
  quantiteG,
  unite: 'G',
  quantite: quantiteG,
  macros: macrosPour(mange, quantiteG),
  lot: 'l1',
  lotNom: null,
  duPlanning: false,
});
const journeeAvec = (...consommations: Consommation[]): Journee => ({
  jour: JOUR,
  objectif: { kcal: 2400, proteines: 160, glucides: 250, lipides: 80 },
  total: { kcal: 1580, proteines: 98, glucides: 150, lipides: 40 },
  consommations,
  prevus: [],
});
const estimee = (mangee: Consommation, minG: number, maxG: number, cuitG: number | null) => ({
  consommation: mangee,
  quantiteEstimee: true,
  fourchette: { minG, maxG },
  cuitG,
  aScanner: false,
});
const sure = (mangee: Consommation): LigneNotee => ({
  consommation: mangee,
  quantiteEstimee: false,
  fourchette: null,
  cuitG: null,
  aScanner: false,
});

describe('RecapRepas', () => {
  let fixture: ComponentFixture<RecapRepas>;
  let base: Consommation[];
  let sheet: unknown;
  const termine = vi.fn();
  const api = {
    modifierConsommation: vi.fn(
      (id: number, _: MomentRepas, ligne: LigneRepas): Observable<Journee> => {
        base = base.map((c) => (c.id === id ? consommation(id, c.aliment, ligne.quantiteG) : c));
        return of(journeeAvec(...base));
      },
    ),
    ajouterRepas: vi.fn((): Observable<unknown> => {
      base = [...base, consommation(40, HUILE, 13)];
      return of({ journee: journeeAvec(...base), ajoutees: [40] });
    }),
    noterRepas: vi.fn((_: RepasDecrit): Observable<RepasNote> => of()),
  };
  const journee = { afficher: vi.fn(), retirer: vi.fn(), aujourdhui: () => JOUR };

  const page = () => fixture.nativeElement as HTMLElement;
  const texte = () => page().textContent!.replace(/\s+/g, ' ');
  const nom = (bouton: HTMLButtonElement) =>
    (bouton.getAttribute('aria-label') ?? bouton.textContent!).trim();
  const toucher = (libelle: RegExp) => {
    [...page().querySelectorAll('button')].find((bouton) => libelle.test(nom(bouton)))!.click();
    fixture.detectChanges();
  };
  const corriger = (phrase: string) => {
    const saisie = page().querySelector('textarea')!;
    saisie.value = phrase;
    saisie.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    toucher(/^Envoyer$/);
  };
  const montrer = (question: QuestionRepas | null = null, jour = JOUR) => {
    base = [consommation(10, RIZ, 80), consommation(11, POULET, 200)];
    fixture = TestBed.createComponent(RecapRepas);
    fixture.componentRef.setInput('repas', {
      journee: { ...journeeAvec(...base), jour },
      moment: 'DINER',
      lignes: [estimee(base[0], 60, 120, 200), sure(base[1])],
      question,
    } satisfies RepasNote);
    fixture.componentInstance.termine.subscribe(termine);
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [RecapRepas],
      providers: [
        { provide: ChironApi, useValue: api },
        {
          provide: DialogueService,
          useValue: { ouvrirFeuille: () => ({ closed: of(sheet) }) },
        },
        { provide: JourneeOlympusService, useValue: journee },
      ],
    });
  });

  it('shows served weights, an honest range and what is left for the day', () => {
    montrer();

    expect(texte()).toMatch(/Riz blanc\s*environ 200\sg cuits/);
    expect(texte()).toMatch(/entre 430 et 640/);
    expect(texte()).toMatch(/Encore 820\skcal et 62\sg de protéines/);
  });

  it('says the day when the meal was logged for another one', () => {
    montrer(null, '2026-12-23');

    expect(texte()).toMatch(/Noté pour mercredi 23 décembre/);
    expect(texte()).not.toContain('Encore');
  });

  it('steps an estimated portion to the bigger one, then back', () => {
    montrer();
    toucher(/^Plus : Riz blanc$/);

    expect(api.modifierConsommation).toHaveBeenLastCalledWith(
      10,
      'DINER',
      expect.objectContaining({ alimentId: 1, quantiteG: 120 }),
    );
    expect(texte()).toMatch(/Riz blanc\s*300\sg cuits/);

    toucher(/^Moins : Riz blanc$/);
    expect(api.modifierConsommation.mock.lastCall![2].quantiteG).toBe(80);
  });

  it('counts two quick taps as two steps', () => {
    const reponses = [new Subject<Journee>(), new Subject<Journee>()];
    api.modifierConsommation.mockReturnValueOnce(reponses[0]).mockReturnValueOnce(reponses[1]);
    montrer();
    toucher(/^Plus : Riz blanc$/);
    toucher(/^Plus : Riz blanc$/);
    expect(api.modifierConsommation).toHaveBeenCalledTimes(1);

    reponses[0].next(journeeAvec(consommation(10, RIZ, 120), base[1]));
    reponses[0].complete();

    expect(api.modifierConsommation.mock.lastCall![2].quantiteG).toBe(150);
  });

  it('reweighs the food the answer is about, then stops asking', () => {
    montrer({
      texte: '200 g de riz : pesés crus ou cuits ?',
      reponses: [
        {
          libelle: 'Crus',
          effet: 'AUCUN',
          ligne: null,
          aliment: null,
          quantiteG: null,
          cuitG: null,
        },
        { libelle: 'Cuits', effet: 'PESER', ligne: 0, aliment: null, quantiteG: 70, cuitG: 175 },
      ],
    });
    toucher(/^Cuits$/);

    expect(api.modifierConsommation.mock.lastCall![2].quantiteG).toBe(70);
    expect(texte()).not.toContain('pesés crus ou cuits');
    expect(texte()).toMatch(/Riz blanc\s*175\sg cuits/);
  });

  it('keeps the question when the answer could not be saved', () => {
    montrer({
      texte: 'Avec de l’huile ?',
      reponses: [
        {
          libelle: '1 cuillère',
          effet: 'AJOUTER',
          ligne: null,
          aliment: HUILE,
          quantiteG: 13,
          cuitG: null,
        },
      ],
    });
    api.ajouterRepas.mockReturnValueOnce(throwError(() => new Error('réseau')));
    toucher(/^1 cuillère$/);
    expect(texte()).toContain("L'enregistrement n'a pas abouti");
    toucher(/^1 cuillère$/);

    const [premier, second] = api.ajouterRepas.mock.calls as unknown as [
      { cle: string; avec: number },
    ][];
    expect(second[0]).toMatchObject({ cle: premier[0].cle, avec: 10 });
    expect(texte()).toContain("Huile d'olive");
    expect(texte()).not.toContain('Avec de l’huile');
  });

  it('replaces the whole meal from a sentence', () => {
    const corrigee = consommation(50, RIZ, 60);
    api.noterRepas.mockReturnValueOnce(
      of({
        journee: journeeAvec(corrigee),
        moment: 'DINER',
        lignes: [sure(corrigee)],
        question: null,
      }),
    );
    montrer();
    corriger('sans poulet');

    expect(api.noterRepas).toHaveBeenCalledWith(
      expect.objectContaining({ texte: 'sans poulet', remplace: [10, 11], jour: JOUR }),
    );
    expect(texte()).not.toContain('Poulet');
  });

  it('gives the sentence back when the correction was not understood', () => {
    montrer();
    const reponse = new Subject<RepasNote>();
    api.noterRepas.mockReturnValueOnce(reponse);
    corriger('bof');
    expect(texte()).toContain('Je corrige');
    reponse.next({
      journee: journeeAvec(...base),
      moment: 'DINER',
      lignes: base.map(sure),
      question: null,
    });
    reponse.complete();
    fixture.detectChanges();

    expect(texte()).toContain("Je n'ai pas compris");
    expect(page().querySelector('textarea')!.value).toBe('bof');
  });

  it('removes a line deleted in its own sheet, and closes once none is left', () => {
    montrer();
    sheet = journeeAvec(base[1]);
    toucher(/^Modifier : Riz blanc/);
    expect(texte()).not.toContain('Riz blanc');

    sheet = journeeAvec();
    toucher(/^Modifier : Poulet/);
    expect(termine).toHaveBeenCalled();
  });

  it('undoes the whole meal', () => {
    montrer();
    toucher(/^Annuler$/);

    expect(journee.retirer).toHaveBeenCalledWith(JOUR, [10, 11]);
    expect(termine).toHaveBeenCalled();
  });
});
