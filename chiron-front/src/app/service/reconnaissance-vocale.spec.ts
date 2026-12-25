import { beforeEach, describe, expect, it, vi } from 'vitest';

const voix = vi.hoisted(() => ({
  disponible: vi.fn(),
  demarrer: vi.fn(),
  arreter: vi.fn(),
  addListener: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => voix,
}));

import { quandLaMemoirePresse } from '../util/memoire-graphique';
import { creerReconnaissance } from './reconnaissance-vocale';

describe('ReconnaissanceNative', () => {
  const ecouteur = { partiel: vi.fn(), final: vi.fn(), erreur: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    voix.addListener.mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) });
    voix.demarrer.mockResolvedValue(undefined);
  });

  it('rend une erreur quand le téléphone refuse le micro', async () => {
    voix.demarrer.mockRejectedValue(new Error('moteur'));

    creerReconnaissance().demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ecouteur.erreur).toHaveBeenCalledWith('moteur'));
  });

  it('rend une erreur quand la passerelle vers le téléphone ne répond pas', async () => {
    voix.addListener.mockRejectedValue(new Error('absent'));

    creerReconnaissance().demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ecouteur.erreur).toHaveBeenCalledWith('absent'));
    expect(voix.demarrer).not.toHaveBeenCalled();
  });

  it('rend la mémoire de la 3D avant d’ouvrir le micro', async () => {
    const ordre: string[] = [];
    quandLaMemoirePresse(() => ordre.push('memoire'));
    voix.demarrer.mockImplementation(async () => void ordre.push('micro'));

    creerReconnaissance().demarrer('fr-FR', ecouteur);

    await vi.waitFor(() => expect(ordre).toEqual(['memoire', 'micro']));
  });
});
