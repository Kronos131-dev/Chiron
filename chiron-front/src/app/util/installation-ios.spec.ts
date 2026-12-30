import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  appareilPour,
  estSurLEcranDAccueil,
  premierBoutonPour,
  situationPour,
} from './installation-ios';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15';
const safari = (version: string) =>
  `${IPHONE} (KHTML, like Gecko) Version/${version} Mobile/15E148 Safari/604.1`;
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

describe('situationPour', () => {
  it.each([
    ['Safari sur iPhone', safari('18.5'), 5, 'iphone'],
    ['Chrome sur iPhone', `${IPHONE} CriOS/143.0 Mobile/15E148 Safari/604.1`, 5, 'horsSafari'],
    ['Firefox sur iPhone', `${IPHONE} FxiOS/140.0 Mobile/15E148 Safari/605.1.15`, 5, 'horsSafari'],
    ['Instagram', `${IPHONE} Mobile/22G100 Instagram 400.0.0 (iPhone17,1)`, 5, 'horsSafari'],
    ['Facebook', `${IPHONE} Mobile/22G100 [FBAN/FBIOS;FBAV/500.0]`, 5, 'horsSafari'],
    ['DuckDuckGo', `${safari('18.5')} DuckDuckGo/7`, 5, 'horsSafari'],
    ['Safari sur iPad', MAC, 5, 'ipad'],
    ['Safari sur Mac', MAC, 0, 'ordinateur'],
    ['Android', 'Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36', 5, 'android'],
    [
      'Windows',
      'Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/143.0 Safari/537.36',
      10,
      'ordinateur',
    ],
  ])('reconnaît %s', (_, signature, pointsTactiles, attendu) => {
    expect(situationPour(signature, pointsTactiles)).toBe(attendu);
  });
});

describe('appareilPour', () => {
  it.each([
    ['Chrome sur iPhone', `${IPHONE} CriOS/143.0 Mobile/15E148 Safari/604.1`, 5, 'iphone'],
    ['Chrome sur iPad', MAC.replace('Version', 'CriOS'), 5, 'ipad'],
    ['un Mac', MAC, 0, 'ordinateur'],
  ])('reconnaît %s quel que soit le navigateur', (_, signature, pointsTactiles, attendu) => {
    expect(appareilPour(signature, pointsTactiles)).toBe(attendu);
  });
});

describe('premierBoutonPour', () => {
  it.each([
    ['17.6', 'partager'],
    ['18.5', 'partager'],
    ['26.0', 'points'],
    ['26.5', 'points'],
    ['27.0', 'lignes'],
    ['28.1', 'lignes'],
  ])('suit la barre de Safari %s', (version, attendu) => {
    expect(premierBoutonPour(safari(version))).toBe(attendu);
  });
});

describe('estSurLEcranDAccueil', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('distingue l icône posée d un onglet de Safari', () => {
    vi.stubGlobal('navigator', { standalone: false });
    expect(estSurLEcranDAccueil()).toBe(false);
    vi.stubGlobal('navigator', { standalone: true });
    expect(estSurLEcranDAccueil()).toBe(true);
  });
});
