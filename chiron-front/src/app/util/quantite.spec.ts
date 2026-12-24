import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nService } from '../service/i18n.service';
import { UniteMenagere } from '../shared/nutrition';
import { quantiteLisible } from './quantite';

describe('quantiteLisible', () => {
  let i18n: I18nService;

  beforeEach(() => {
    i18n = TestBed.inject(I18nService);
    i18n.setLang('fr');
  });

  it.each<[number, UniteMenagere, string]>([
    [2, 'PIECE', '2 pièces'],
    [1.5, 'PIECE', '1,5 pièce'],
    [3, 'PORTION', '3 portions'],
    [2, 'CAS', '2 c. à soupe'],
    [80, 'G', '80 g'],
  ])('writes %s %s as « %s »', (quantite, unite, attendu) => {
    expect(quantiteLisible({ quantiteG: 1, unite, quantite }, i18n)).toBe(
      attendu.replace(' ', '\u00a0'),
    );
  });
});
