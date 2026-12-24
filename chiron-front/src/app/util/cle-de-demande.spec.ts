import { describe, expect, it } from 'vitest';
import { CleDeDemande } from './cle-de-demande';

describe('CleDeDemande', () => {
  it('keeps the same key while the same request is sent again', () => {
    const cles = new CleDeDemande();
    const premiere = cles.pour({ texte: 'deux œufs' });

    expect(cles.pour({ texte: 'deux œufs' })).toBe(premiere);
    expect(cles.pour({ texte: 'trois œufs' })).not.toBe(premiere);
  });

  it('gives a new key once the request went through', () => {
    const cles = new CleDeDemande();
    const premiere = cles.pour('un peu plus');
    cles.aboutie();

    expect(cles.pour('un peu plus')).not.toBe(premiere);
  });
});
