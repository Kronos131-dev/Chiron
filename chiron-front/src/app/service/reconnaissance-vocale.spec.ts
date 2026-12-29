import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { quandLaMemoirePresse } from '../util/memoire-graphique';
import { ReconnaissanceNative, ReconnaissanceWeb } from './reconnaissance-vocale';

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

describe('ReconnaissanceWeb', () => {
  class Moteur {
    static dernier: Moteur;
    onresult!: (evenement: unknown) => void;
    onerror!: (evenement: unknown) => void;
    onend!: () => void;
    start = vi.fn();
    stop = vi.fn();
    constructor() {
      Moteur.dernier = this;
    }
    dire(transcript: string, isFinal: boolean): void {
      this.onresult({ results: [Object.assign([{ transcript }], { isFinal })] });
    }
  }
  const ecouteur = { partiel: vi.fn(), final: vi.fn(), erreur: vi.fn() };
  let reconnaissance: ReconnaissanceWeb;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    vi.stubGlobal('webkitSpeechRecognition', Moteur);
    reconnaissance = new ReconnaissanceWeb();
    reconnaissance.demarrer('fr-FR', ecouteur);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('rend la phrase une seule fois quand le navigateur la termine', () => {
    Moteur.dernier.dire('deux œufs', false);
    Moteur.dernier.dire('deux œufs et du riz', true);
    Moteur.dernier.onend();

    expect(ecouteur.partiel).toHaveBeenCalledWith('deux œufs');
    expect(ecouteur.final).toHaveBeenCalledExactlyOnceWith('deux œufs et du riz');
    expect(ecouteur.erreur).not.toHaveBeenCalled();
  });

  it('garde ce qui a été dit quand le micro se coupe sans résultat final', () => {
    Moteur.dernier.dire('deux œufs', false);
    Moteur.dernier.onend();

    expect(ecouteur.final).toHaveBeenCalledExactlyOnceWith('deux œufs');
  });

  it('prévient quand le micro se coupe sans avoir rien entendu', () => {
    Moteur.dernier.onend();

    expect(ecouteur.erreur).toHaveBeenCalledExactlyOnceWith('no-speech');
  });

  it('cesse d’attendre un navigateur qui ne répond jamais', () => {
    vi.advanceTimersByTime(60_000);

    expect(ecouteur.erreur).toHaveBeenCalledExactlyOnceWith('no-speech');
    expect(Moteur.dernier.stop).toHaveBeenCalled();
  });

  it('n’entend plus rien une fois arrêtée', () => {
    Moteur.dernier.dire('deux œufs', false);
    reconnaissance.arreter();
    Moteur.dernier.dire('deux œufs et du riz', true);
    Moteur.dernier.onerror({ error: 'aborted' });
    Moteur.dernier.onend();
    vi.advanceTimersByTime(60_000);

    expect(ecouteur.final).not.toHaveBeenCalled();
    expect(ecouteur.erreur).not.toHaveBeenCalled();
  });
});
