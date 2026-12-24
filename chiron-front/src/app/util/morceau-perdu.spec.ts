import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reprendreLaPagePerdue } from './morceau-perdu';

const PERDU = new TypeError(
  'Failed to fetch dynamically imported module: https://exemple.fr/chunk-A.js',
);

describe('reprendreLaPagePerdue', () => {
  const ouvrir = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    ouvrir.mockReset();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  });

  it('rouvre l’écran voulu quand son fichier a disparu du serveur', () => {
    reprendreLaPagePerdue({ error: PERDU, url: '/programme' }, ouvrir);

    expect(ouvrir).toHaveBeenCalledExactlyOnceWith('/programme');
  });

  it('ne tourne pas en rond si le fichier manque encore', () => {
    reprendreLaPagePerdue({ error: PERDU, url: '/programme' }, ouvrir);
    reprendreLaPagePerdue({ error: PERDU, url: '/programme' }, ouvrir);

    expect(ouvrir).toHaveBeenCalledOnce();
  });

  it('laisse la page en place sans réseau', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    reprendreLaPagePerdue({ error: PERDU, url: '/programme' }, ouvrir);

    expect(ouvrir).not.toHaveBeenCalled();
  });

  it('ne recharge pas pour une autre erreur', () => {
    reprendreLaPagePerdue({ error: new Error('403'), url: '/programme' }, ouvrir);

    expect(ouvrir).not.toHaveBeenCalled();
  });
});
