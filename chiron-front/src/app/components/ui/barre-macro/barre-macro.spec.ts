import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BarreMacro } from './barre-macro';

describe('BarreMacro', () => {
  beforeEach(() => localStorage.setItem('chiron_lang', 'fr'));

  function rendre(entrees: Record<string, unknown>) {
    const fixture = TestBed.createComponent(BarreMacro);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    fixture.detectChanges();
    const hote = fixture.nativeElement as HTMLElement;
    return {
      texte: hote.querySelector('dd')!.textContent!.trim().replace(/\s/g, ' '),
      largeur: hote.querySelector<HTMLElement>('dd span')!.style.width,
    };
  }

  it('remplit la barre selon l objectif, sans jamais déborder', () => {
    expect(rendre({ macro: 'proteines', valeur: 60, objectif: 120 })).toEqual({
      texte: '60 / 120 g',
      largeur: '50%',
    });
    expect(rendre({ macro: 'proteines', valeur: 200, objectif: 120 }).largeur).toBe('100%');
  });

  it('prévient quand un aliment ne donne pas ses fibres', () => {
    expect(rendre({ macro: 'fibres', valeur: 12, objectif: 30, partielle: true }).texte).toBe(
      'au moins 12 / 30 g',
    );
  });

  it('n invente pas un zéro quand aucune valeur n est connue', () => {
    expect(rendre({ macro: 'fibres', valeur: null, objectif: 30 }).texte).toBe('—');
  });
});
