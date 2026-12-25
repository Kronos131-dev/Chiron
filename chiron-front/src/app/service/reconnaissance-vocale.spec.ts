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
});
