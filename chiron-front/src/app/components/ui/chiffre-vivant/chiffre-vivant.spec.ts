import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChiffreVivant } from './chiffre-vivant';

describe('ChiffreVivant', () => {
  let fixture: ComponentFixture<ChiffreVivant>;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    TestBed.configureTestingModule({ imports: [ChiffreVivant] });
    fixture = TestBed.createComponent(ChiffreVivant);
  });

  function montrer(valeur: number): HTMLElement[] {
    fixture.componentRef.setInput('valeur', valeur);
    fixture.detectChanges();
    return [...fixture.nativeElement.querySelectorAll('.rouleau')] as HTMLElement[];
  }

  it('se lit d une traite pour un lecteur d écran', () => {
    montrer(1420);

    expect(fixture.nativeElement.querySelector('.sr-only').textContent).toMatch(/^1\s420$/);
    expect(fixture.nativeElement.querySelector('.signes').getAttribute('aria-hidden')).toBe('true');
  });

  it('fait rouler les unités sans les remplacer quand le nombre s allonge', () => {
    const unites = montrer(95).at(-1)!;

    const apres = montrer(103);

    expect(apres).toHaveLength(3);
    expect(apres.at(-1)).toBe(unites);
    expect(unites.style.transform).toBe('translateY(-30%)');
  });
});
