import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quandLaMemoirePresse } from '../util/memoire-graphique';
import { ReconnaissanceNative } from './reconnaissance-vocale';

describe('ReconnaissanceNative', () => {
  const voix = {
    disponible: vi.fn(),
    demarrer: vi.fn(),
    arreter: vi.fn(),
    addListener: vi.fn(),
  };
  const ecouteur = { partiel: vi.fn(), final: vi.fn(), erreur: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    voix.addListener.mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) });
    voix.demarrer.mockResolvedValue(undefined);
    voix.arreter.mockResolvedValue(undefined);
  });

  it('rend une erreur quand le téléphone refuse le micro', async () => {
    voix.demarrer.mockRejectedValue(new Error('moteur'));

    new ReconnaissanceNative(voix).demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ecouteur.erreur).toHaveBeenCalledWith('moteur'));
  });

  it('rend une erreur quand la passerelle vers le téléphone ne répond pas', async () => {
    voix.addListener.mockRejectedValue(new Error('absent'));

    new ReconnaissanceNative(voix).demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ecouteur.erreur).toHaveBeenCalledWith('absent'));
    expect(voix.demarrer).not.toHaveBeenCalled();
  });

  it('rend la mémoire de la 3D avant d’ouvrir le micro', async () => {
    const ordre: string[] = [];
    quandLaMemoirePresse(() => ordre.push('memoire'));
    voix.demarrer.mockImplementation(async () => void ordre.push('micro'));

    new ReconnaissanceNative(voix).demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ordre).toEqual(['memoire', 'micro']));
  });

  it('n’ouvre pas le micro quand on referme avant qu’il soit prêt', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    let brancher: (abonnement: { remove: typeof remove }) => void = () => {};
    voix.addListener.mockReturnValue(new Promise((suite) => (brancher = suite)));
    const reconnaissance = new ReconnaissanceNative(voix);

    reconnaissance.demarrer('fr-FR', ecouteur);
    reconnaissance.arreter();
    brancher({ remove });

    await vi.waitFor(() => expect(remove).toHaveBeenCalled());
    expect(voix.demarrer).not.toHaveBeenCalled();
    expect(ecouteur.erreur).not.toHaveBeenCalled();
  });

  it('n’ouvre qu’un seul micro quand on appuie plusieurs fois', async () => {
    const reconnaissance = new ReconnaissanceNative(voix);

    reconnaissance.demarrer('fr-FR', { ...ecouteur });
    reconnaissance.arreter();
    reconnaissance.demarrer('fr-FR', { ...ecouteur });
    reconnaissance.demarrer('fr-FR', { ...ecouteur });

    await vi.waitFor(() => expect(voix.demarrer).toHaveBeenCalled());
    expect(voix.demarrer).toHaveBeenCalledOnce();
  });
});
