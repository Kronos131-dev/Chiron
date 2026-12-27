import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { HaltereCharge } from './haltere-charge';

describe('HaltereCharge', () => {
  beforeEach(() => localStorage.setItem('chiron_lang', 'fr'));

  function images(poids: number | null): string[] {
    const fixture = TestBed.createComponent(HaltereCharge);
    fixture.componentRef.setInput('poids', poids);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return [...element.querySelectorAll('img')].map(
      (image) => image.getAttribute('src')!.match(/([^/]+)\.webp$/)![1],
    );
  }

  it('charge les deux bouts en miroir, du plus lointain au plus proche', () => {
    expect(images(16)).toEqual([
      'embout',
      'disque-2',
      'disque-5',
      'poignee',
      'disque-5',
      'disque-2',
      'embout',
    ]);
  });

  it('laisse le manche nu sans charge', () => {
    expect(images(null)).toEqual(['embout', 'poignee', 'embout']);
  });
});
