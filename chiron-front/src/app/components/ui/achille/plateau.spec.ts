import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Atelier } from './atelier';
import type { Fonderie } from './fonderie';
import { libererLaMemoireGraphique } from '../../../util/memoire-graphique';
import { Equipement, Locataire, Plateau } from './plateau';

const DEUX_MINUTES_MS = 120_000;

@Injectable()
class PlateauDEssai extends Plateau {
  readonly montes: Equipement[] = [];
  enPanne = false;

  protected override async construire(): Promise<Equipement> {
    if (this.enPanne) throw new Error('Pas de carte graphique');
    const atelier = () => ({ fermer: vi.fn() }) as unknown as Atelier;
    const fonderie = {
      toile: document.createElement('canvas'),
      fermer: vi.fn(),
    } as unknown as Fonderie;
    const equipement = { fonderie, vivant: atelier(), chambre: atelier() };
    this.montes.push(equipement);
    return equipement;
  }
}

function ecran() {
  return {
    hote: document.createElement('div'),
    recevoir: vi.fn(),
    ceder: vi.fn(),
    repeindre: vi.fn(),
    renoncer: vi.fn(),
  } satisfies Locataire;
}

function montrerLaPage(etat: DocumentVisibilityState): void {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(etat);
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('Plateau', () => {
  let plateau: PlateauDEssai;
  const toile = () => plateau.montes.at(-1)!.fonderie.toile;
  const perdreLaCarte = () => toile().dispatchEvent(new Event('webglcontextlost'));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    TestBed.configureTestingModule({ providers: [PlateauDEssai] });
    plateau = TestBed.inject(PlateauDEssai);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ne monte qu’un seul moteur 3D, quel que soit le nombre d’écrans traversés', async () => {
    for (let passage = 0; passage < 5; passage++) {
      const visite = ecran();
      await plateau.louer(visite);
      expect(visite.hote.contains(toile())).toBe(true);
      plateau.rendre(visite);
    }

    expect(plateau.montes).toHaveLength(1);
  });

  it('rend la toile à l’écran du dessous quand le plein écran se ferme', async () => {
    const [fiche, examen] = [ecran(), ecran()];
    await plateau.louer(fiche);
    await plateau.louer(examen);
    expect(fiche.ceder).toHaveBeenCalledOnce();
    expect(examen.hote.contains(toile())).toBe(true);

    plateau.rendre(examen);
    await vi.advanceTimersByTimeAsync(0);

    expect(fiche.hote.contains(toile())).toBe(true);
    expect(fiche.recevoir).toHaveBeenCalledTimes(2);
  });

  it('garde la toile à l’écran du dessus quand celui du dessous disparaît', async () => {
    const [fiche, examen] = [ecran(), ecran()];
    await plateau.louer(fiche);
    await plateau.louer(examen);

    plateau.rendre(fiche);
    await vi.advanceTimersByTimeAsync(0);

    expect(examen.hote.contains(toile())).toBe(true);
    expect(examen.recevoir).toHaveBeenCalledOnce();
  });

  it('rend la mémoire quand plus aucun écran ne montre la statue', async () => {
    const visite = ecran();
    await plateau.louer(visite);
    plateau.rendre(visite);

    await vi.advanceTimersByTimeAsync(DEUX_MINUTES_MS);

    expect(plateau.montes[0].fonderie.fermer).toHaveBeenCalledOnce();
  });

  it('rend la mémoire tout de suite quand le micro s’ouvre', async () => {
    const visite = ecran();
    await plateau.louer(visite);
    plateau.rendre(visite);

    libererLaMemoireGraphique();
    await vi.advanceTimersByTimeAsync(0);

    expect(plateau.montes[0].fonderie.fermer).toHaveBeenCalledOnce();
  });

  it('rend la mémoire téléphone posé, et remonte la scène au retour', async () => {
    const seance = ecran();
    await plateau.louer(seance);

    montrerLaPage('hidden');
    await vi.advanceTimersByTimeAsync(DEUX_MINUTES_MS);
    expect(plateau.montes[0].fonderie.fermer).toHaveBeenCalledOnce();
    expect(seance.ceder).toHaveBeenCalledOnce();

    montrerLaPage('visible');
    await vi.advanceTimersByTimeAsync(0);
    expect(plateau.montes).toHaveLength(2);
    expect(seance.hote.contains(toile())).toBe(true);
  });

  it('remonte la scène quand Android reprend la carte graphique', async () => {
    const seance = ecran();
    await plateau.louer(seance);

    perdreLaCarte();
    await vi.advanceTimersByTimeAsync(0);

    expect(plateau.montes).toHaveLength(2);
    expect(seance.recevoir).toHaveBeenCalledTimes(2);
    expect(seance.renoncer).not.toHaveBeenCalled();
  });

  it('renonce à la statue plutôt que d’insister sur un téléphone qui la refuse', async () => {
    const seance = ecran();
    await plateau.louer(seance);

    for (let perte = 0; perte < 3; perte++) {
      perdreLaCarte();
      await vi.advanceTimersByTimeAsync(0);
    }

    expect(plateau.montes).toHaveLength(3);
    expect(seance.renoncer).toHaveBeenCalledOnce();
  });

  it('prévient l’écran quand la scène ne peut pas se monter', async () => {
    plateau.enPanne = true;
    const seance = ecran();

    await plateau.louer(seance);

    expect(seance.renoncer).toHaveBeenCalledOnce();
  });

  it('photographie un geste une fois ses matières prêtes, puis rend l’image à l’écran', async () => {
    const seance = ecran();
    await plateau.louer(seance);
    const { chambre, fonderie } = plateau.montes[0];
    const suite: string[] = [];
    Object.assign(fonderie, {
      rendu: { setPixelRatio: vi.fn(), setSize: vi.fn() },
      relever: () => (suite.push('relever'), Promise.resolve('photo')),
    });
    Object.assign(chambre, {
      composerLaPhoto: () => suite.push('composer'),
      compiler: () => Promise.resolve(suite.push('compiler')),
      photographier: () => suite.push('photographier'),
    });
    seance.repeindre.mockImplementation(() => suite.push('repeindre'));

    const photo = plateau.photographier({ cles: [] }, 'barre', {}, 240);
    await vi.advanceTimersByTimeAsync(0);

    expect(await photo).toBe('photo');
    expect(suite).toEqual(['composer', 'compiler', 'photographier', 'relever', 'repeindre']);
  });
});
