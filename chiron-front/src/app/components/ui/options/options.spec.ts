import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Options } from './options';

describe('Options', () => {
  let fixture: ComponentFixture<Options>;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    fixture = TestBed.createComponent(Options);
    fixture.componentRef.setInput('libelle', 'Matériel');
    fixture.componentRef.setInput('options', [
      { valeur: 'BARRE', cle: 'equip.BARRE' },
      { valeur: 'HALTERES', cle: 'equip.HALTERES' },
    ]);
    fixture.componentRef.setInput('choix', ['BARRE']);
  });

  function cocher(valeur: string): void {
    fixture.detectChanges();
    fixture.nativeElement.querySelector(`input[value="${valeur}"]`).click();
    fixture.detectChanges();
  }

  it('remplace le choix quand un seul est permis', () => {
    cocher('HALTERES');

    expect(fixture.componentInstance.choix()).toEqual(['HALTERES']);
  });

  it('ajoute puis retire quand plusieurs sont permis', () => {
    fixture.componentRef.setInput('multiple', true);

    cocher('HALTERES');
    expect(fixture.componentInstance.choix()).toEqual(['BARRE', 'HALTERES']);

    cocher('BARRE');
    expect(fixture.componentInstance.choix()).toEqual(['HALTERES']);
  });
});
