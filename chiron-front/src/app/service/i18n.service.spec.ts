import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let i18n: I18nService;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    i18n = TestBed.inject(I18nService);
  });

  it('accorde le mot avec le nombre', () => {
    expect(i18n.pluriel('today.series', 1)).toBe('1\u00a0série');
    expect(i18n.pluriel('today.series', 18)).toBe('18\u00a0séries');
  });

  it('suit la règle de zéro de chaque langue', () => {
    expect(i18n.pluriel('today.series', 0)).toBe('0\u00a0série');

    i18n.setLang('en');

    expect(i18n.pluriel('today.series', 0)).toBe('0\u00a0sets');
  });

  it('ne laisse pas un nombre seul en fin de ligne', () => {
    expect(i18n.t('journal.exercices.plusieurs', { n: 6 })).toBe('6\u00a0exercices');
  });

  it('annonce la langue au document pour les lecteurs d écran', () => {
    i18n.setLang('en');

    expect(document.documentElement.lang).toBe('en');
  });
});
