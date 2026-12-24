import { describe, expect, it } from 'vitest';
import { refermerLeGras } from './gras-en-cours';

describe('refermerLeGras', () => {
  it.each([
    ['**3 séries', '**3 séries**'],
    ['Vise **82,5 ', 'Vise **82,5**'],
    ['Vise **', 'Vise '],
    ['**3 séries** au **squat', '**3 séries** au **squat**'],
  ])('ferme le gras que la réponse n’a pas encore refermé : %s', (recu, montre) => {
    expect(refermerLeGras(recu)).toBe(montre);
  });

  it.each(['**3 séries** notées.\n', 'Aucun gras ici ', ''])(
    'laisse le reste intact : %s',
    (texte) => {
      expect(refermerLeGras(texte)).toBe(texte);
    },
  );
});
