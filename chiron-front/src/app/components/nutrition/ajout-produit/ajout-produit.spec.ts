import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { AjoutRepas, Aliment } from '../../../shared/nutrition';
import { AjoutProduit } from './ajout-produit';

const CEREALES: Aliment = {
  id: 90,
  nom: 'Céréales complètes',
  source: 'OPEN_FOOD_FACTS',
  personnel: false,
  portionG: 40,
  kcal: 380,
  proteines: 10,
  glucides: 70,
  lipides: 5,
  fibres: 9,
};
const AJOUTE = { journee: {}, ajoutees: [52] };

describe('AjoutProduit', () => {
  let fixture: ComponentFixture<AjoutProduit>;
  const fermer = vi.fn();
  const api = { ajouterRepas: vi.fn((_: AjoutRepas) => of(AJOUTE)) };
  const page = () => fixture.nativeElement as HTMLElement;
  const ajouter = () =>
    [...page().querySelectorAll('button')].find((bouton) => /Ajouter/.test(bouton.textContent!))!;
  const saisir = (quantite: string) => {
    const champ = page().querySelector<HTMLInputElement>('input[inputmode="decimal"]')!;
    champ.value = quantite;
    champ.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [AjoutProduit],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogRef, useValue: { close: fermer } },
        { provide: DIALOG_DATA, useValue: { jour: '2026-12-23', aliment: CEREALES } },
      ],
    });
    fixture = TestBed.createComponent(AjoutProduit);
    fixture.detectChanges();
  });

  it('propose une portion du fabricant et l ajoute en un toucher', () => {
    expect(ajouter().textContent).toMatch(/152\skcal/);
    ajouter().click();

    expect(api.ajouterRepas).toHaveBeenCalledWith(
      expect.objectContaining({
        jour: '2026-12-23',
        lignes: [{ alimentId: 90, quantiteG: 40, unite: 'PORTION', quantite: 1 }],
      }),
    );
    expect(fermer).toHaveBeenCalledWith(AJOUTE);
  });

  it('suit la quantité saisie', () => {
    saisir('2');

    expect(ajouter().textContent).toMatch(/304\skcal/);
  });

  it('garde la même clé pour un nouvel essai, pas pour une autre quantité', () => {
    api.ajouterRepas.mockReturnValue(throwError(() => new Error('réseau')));
    ajouter().click();
    fixture.detectChanges();
    expect(page().textContent).toContain("L'enregistrement n'a pas abouti");
    ajouter().click();
    saisir('2');
    ajouter().click();

    const [premier, second, troisieme] = api.ajouterRepas.mock.calls.map(([repas]) => repas.cle);
    expect(second).toBe(premier);
    expect(troisieme).not.toBe(premier);
    expect(fermer).not.toHaveBeenCalled();
  });
});
