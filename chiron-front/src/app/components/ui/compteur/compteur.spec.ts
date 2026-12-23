import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Compteur } from './compteur';

describe('Compteur', () => {
  let fixture: ComponentFixture<Compteur>;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    fixture = TestBed.createComponent(Compteur);
    fixture.componentRef.setInput('libelle', 'Poids');
    fixture.componentRef.setInput('pas', 2.5);
    fixture.componentRef.setInput('min', 20);
    fixture.componentRef.setInput('max', 100);
    fixture.componentRef.setInput('depart', 60);
  });

  afterEach(() => vi.useRealTimers());

  function bouton(nom: string): HTMLButtonElement {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector(`button[aria-label="${nom} : Poids"]`);
  }

  function champ(): HTMLInputElement {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('input');
  }

  function ecrire(texte: string): void {
    const saisie = champ();
    saisie.value = texte;
    saisie.dispatchEvent(new Event('change'));
  }

  it('part d une valeur plausible quand rien n est rempli', () => {
    bouton('Augmenter').click();

    expect(fixture.componentInstance.valeur()).toBe(60);
  });

  it('avance d un pas sans dépasser les bornes', () => {
    fixture.componentRef.setInput('valeur', 97.5);

    bouton('Augmenter').click();
    bouton('Augmenter').click();

    expect(fixture.componentInstance.valeur()).toBe(100);
  });

  it('accepte la virgule française et l affiche', () => {
    ecrire('82,5');

    expect(fixture.componentInstance.valeur()).toBe(82.5);
    expect(champ().value).toBe('82,5');
  });

  it('rétablit la valeur quand la saisie n est pas un nombre', () => {
    fixture.componentRef.setInput('valeur', 80);

    ecrire('lourd');

    expect(fixture.componentInstance.valeur()).toBe(80);
    expect(champ().value).toBe('80');
  });

  it('défile tant que le doigt reste appuyé, puis s arrête', () => {
    vi.useFakeTimers();
    fixture.componentRef.setInput('valeur', 60);
    const plus = bouton('Augmenter');

    plus.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(420 + 80 * 3);
    plus.dispatchEvent(new Event('pointerup'));
    plus.click();
    vi.advanceTimersByTime(1000);

    expect(fixture.componentInstance.valeur()).toBe(70);
  });
});
