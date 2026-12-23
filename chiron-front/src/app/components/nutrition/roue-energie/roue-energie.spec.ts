import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RoueEnergie } from './roue-energie';

describe('RoueEnergie', () => {
  beforeEach(() => localStorage.setItem('chiron_lang', 'fr'));

  function afficher(entrees: Record<string, unknown>): HTMLElement {
    const fixture = TestBed.createComponent(RoueEnergie);
    Object.entries(entrees).forEach(([nom, valeur]) => fixture.componentRef.setInput(nom, valeur));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const cercles = (element: HTMLElement) => element.querySelectorAll('svg circle').length;
  const texte = (element: HTMLElement) => element.textContent!.replace(/\s+/g, ' ');

  it('met les calories brûlées face aux calories mangées', () => {
    const element = afficher({ mangees: 1240, objectif: 2300, brulees: 1870, releveA: '14:30' });

    expect(texte(element)).toContain('630 de plus que mangées');
    expect(texte(element)).toContain('brûlées à 14:30');
    expect(element.querySelector('svg')?.getAttribute('aria-label')).toMatch(
      /1870\s+kcal\s+brûlées/,
    );
    expect(cercles(element)).toBe(4);
  });

  it('superpose les deux arcs sur le même anneau', () => {
    const element = afficher({ mangees: 1240, objectif: 2300, brulees: 1870 });
    const rayons = [...element.querySelectorAll('svg circle')].map((c) => c.getAttribute('r'));

    expect(new Set(rayons).size).toBe(1);
    expect(element.querySelector('svg line')).toBeNull();
  });

  it("marque l'objectif d'un trait quand la dépense le dépasse", () => {
    const element = afficher({ mangees: 1400, objectif: 2100, brulees: 2800 });
    const restes = [...element.querySelectorAll('svg circle[stroke-dashoffset]')].map((c) =>
      Number(c.getAttribute('stroke-dashoffset')),
    );

    expect(restes).toEqual([0, 50, 50]);
    expect(element.querySelector('svg line')?.getAttribute('transform')).toBe('rotate(270 50 50)');
  });

  it('garde un seul anneau sans montre', () => {
    const element = afficher({ mangees: 1240, objectif: 2300 });

    expect(cercles(element)).toBe(2);
    expect(texte(element)).not.toContain('brûlées');
  });
});
