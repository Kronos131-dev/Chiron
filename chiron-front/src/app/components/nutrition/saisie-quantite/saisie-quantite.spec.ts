import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SaisieQuantite } from './saisie-quantite';

describe('SaisieQuantite', () => {
  let fixture: ComponentFixture<SaisieQuantite>;
  const element = <T extends HTMLElement>(selecteur: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selecteur)!;
  const changer = (champ: HTMLInputElement | HTMLSelectElement, valeur: string) => {
    champ.value = valeur;
    champ.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(SaisieQuantite);
    fixture.componentRef.setInput('nom', "Huile d'olive");
    fixture.componentRef.setInput('aliment', { nom: "Huile d'olive", portionG: null });
    fixture.componentRef.setInput('valeur', { quantiteG: 27, unite: 'G', quantite: 27 });
    fixture.detectChanges();
  });

  it("garde la masse estimée quand on change d'unité", () => {
    changer(element<HTMLSelectElement>('select'), 'CAS');

    expect(fixture.componentInstance.valeur()).toEqual({
      quantiteG: 27,
      unite: 'CAS',
      quantite: 2,
    });
  });

  it('accepte la virgule et calcule la masse', () => {
    changer(element<HTMLSelectElement>('select'), 'CAS');
    changer(element<HTMLInputElement>('input'), '1,5');

    expect(fixture.componentInstance.valeur().quantiteG).toBeCloseTo(20.25);
  });

  it("revient à la dernière valeur quand la saisie n'est pas un nombre", () => {
    changer(element<HTMLInputElement>('input'), '');

    expect(element<HTMLInputElement>('input').value).toBe('27');
  });
});
