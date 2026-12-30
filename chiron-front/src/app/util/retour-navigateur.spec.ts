import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { intercepterRetour } from '../service/plateforme';
import { surveillerLeRetour } from './retour-navigateur';

describe('garderLEcranAuRetour', () => {
  const routeur = vi.fn();
  const liberations: (() => void)[] = [];

  const ouvrir = (nom: string, fermees: string[]) => {
    const liberer = intercepterRetour(() => {
      fermees.push(nom);
      liberer();
    });
    liberations.push(liberer);
    return liberer;
  };

  beforeAll(() => surveillerLeRetour());

  const reculer = async () => {
    history.back();
    await new Promise((resolve) => setTimeout(resolve, 60));
  };

  beforeEach(() => {
    history.pushState({ navigationId: 1 }, '', '/nutrition');
    history.pushState({ navigationId: 2 }, '', '/nutrition/repas');
    routeur.mockReset();
    window.addEventListener('popstate', routeur);
  });

  afterEach(() => {
    liberations.splice(0).forEach((liberer) => liberer());
    window.removeEventListener('popstate', routeur);
    vi.unstubAllGlobals();
  });

  it('ferme la feuille ouverte et reste sur l écran, sans rien dire au routeur', async () => {
    const fermees: string[] = [];
    ouvrir('repas', fermees);

    await reculer();

    expect(fermees).toEqual(['repas']);
    expect(location.pathname).toBe('/nutrition/repas');
    expect(history.state).toEqual({ navigationId: 2 });
    expect(routeur).not.toHaveBeenCalled();
  });

  it('ferme une feuille à la fois, puis change d écran', async () => {
    const fermees: string[] = [];
    ouvrir('aliment', fermees);
    ouvrir('confirmation', fermees);

    await reculer();
    expect(fermees).toEqual(['confirmation']);

    await reculer();
    expect(fermees).toEqual(['confirmation', 'aliment']);
    expect(location.pathname).toBe('/nutrition/repas');

    await reculer();
    expect(location.pathname).toBe('/nutrition');
    expect(routeur).toHaveBeenCalledTimes(1);
  });

  it('change d écran quand la feuille a été fermée à la main', async () => {
    const fermees: string[] = [];
    ouvrir('repas', fermees)();

    await reculer();

    expect(fermees).toEqual([]);
    expect(location.pathname).toBe('/nutrition');
    expect(routeur).toHaveBeenCalledTimes(1);
  });

  it('laisse un écran où revenir quand le précédent n est pas Chiron', () => {
    const premier = { index: 0, sameDocument: true };
    vi.stubGlobal('navigation', { currentEntry: premier, entries: () => [premier] });
    const copier = vi.spyOn(history, 'pushState');

    ouvrir('menu', []);

    expect(copier).toHaveBeenCalledWith({ navigationId: 2 }, '');
    copier.mockRestore();
  });
});
