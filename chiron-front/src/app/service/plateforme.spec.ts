import { afterEach, describe, expect, it, vi } from 'vitest';
import { aUnAppareilPhoto, suivreLIcone } from './plateforme';

describe('suivreLIcone', () => {
  it('rend à l écran de connexion ce que Google a renvoyé', () => {
    const ouvrir = vi.fn();

    suivreLIcone('chiron://connexion-google?code=abc-_1', ouvrir);

    expect(ouvrir).toHaveBeenCalledWith('/connexion-google?code=abc-_1');
  });

  it('ignore une adresse inconnue', () => {
    const ouvrir = vi.fn();

    suivreLIcone('chiron://connexion-google-pirate?code=1', ouvrir);
    suivreLIcone('chiron://inconnu', ouvrir);

    expect(ouvrir).not.toHaveBeenCalled();
  });
});

describe('aUnAppareilPhoto', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['un téléphone sur le site', true],
    ['un ordinateur', false],
  ])('distingue %s', (_, tactile) => {
    vi.stubGlobal('matchMedia', (requete: string) => ({
      matches: requete === '(pointer: coarse)' && tactile,
    }));

    expect(aUnAppareilPhoto()).toBe(tactile);
  });
});
