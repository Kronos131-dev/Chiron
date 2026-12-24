import { describe, expect, it } from 'vitest';

import { corrigerVocabulaire } from './vocabulaire-vocal';

describe('corrigerVocabulaire', () => {
  it('leaves everyday words alone', () => {
    const phrases = [
      'Dix répétitions à 80',
      "J'ai bu du lait et mangé une crêpe",
      'Ça touche ma pêche au thon',
      'Le poulpe avec des chips',
      'Bref, le coeur le plus haut à 160',
    ];

    for (const phrase of phrases) expect(corrigerVocabulaire(phrase)).toBe(phrase);
  });

  it('repairs the expressions that mean nothing else', () => {
    expect(corrigerVocabulaire('La poule donne à 60 kilos')).toBe('lat pulldown à 60 kilos');
    expect(corrigerVocabulaire('trois séries de chaise presse')).toBe(
      'trois séries de chest press',
    );
  });
});
