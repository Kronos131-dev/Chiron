import { Dialog } from '@angular/cdk/dialog';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { NOUVEAUTES, Nouveautes, nouveautesManquees } from '../shared/nouveautes';
import { AuthService } from './auth.service';
import { NavigationService } from './navigation.service';
import { NouveautesService } from './nouveautes.service';

describe('NouveautesService', () => {
  const url = signal('/');
  let compte: string;
  let nouveautes: NouveautesService;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    url.set('/');
    compte = 'alice';
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { getUsername: () => compte } },
        { provide: NavigationService, useValue: { url } },
      ],
    });
    nouveautes = TestBed.inject(NouveautesService);
  });

  afterEach(() => TestBed.inject(Dialog).closeAll());

  async function ouvrirLAccueil(): Promise<HTMLElement | null> {
    await nouveautes.montrer();
    await TestBed.inject(ApplicationRef).whenStable();
    return document.querySelector<HTMLElement>('app-nouveautes-version');
  }

  it('montre la version une seule fois à chaque compte, jusqu à la croix', async () => {
    const popup = await ouvrirLAccueil();
    expect(popup?.textContent).toContain(NOUVEAUTES[0].version);
    expect(popup?.querySelectorAll('li')).toHaveLength(NOUVEAUTES[0].points.length);

    popup!.querySelector<HTMLButtonElement>('[aria-label="Fermer"]')!.click();
    expect(await ouvrirLAccueil()).toBeNull();

    compte = 'bob';
    expect(await ouvrirLAccueil()).not.toBeNull();
  });

  it('revient à la version suivante', async () => {
    localStorage.setItem('chiron.nouveautesVues.alice', '1.0.0');
    expect(await ouvrirLAccueil()).not.toBeNull();
  });

  it('attend l accueil', async () => {
    url.set('/session/3');
    expect(await ouvrirLAccueil()).toBeNull();
    url.set('/');
    expect(await ouvrirLAccueil()).not.toBeNull();
  });

  it('se lit en quelques secondes dans les deux langues', () => {
    expect(NOUVEAUTES.length).toBeGreaterThan(0);
    for (const { points } of NOUVEAUTES) {
      expect(points.length).toBeGreaterThan(0);
      expect(points.length).toBeLessThanOrEqual(4);
    }
    for (const { cle } of NOUVEAUTES.flatMap(({ points }) => points)) {
      for (const textes of [fr, en]) {
        const titre = textes[`nouveautes.${cle}.titre`];
        const aide = textes[`nouveautes.${cle}.aide`];
        expect(titre, cle).toBeTruthy();
        expect(aide, cle).toBeTruthy();
        expect(titre.length, titre).toBeLessThanOrEqual(30);
        expect(aide.length, aide).toBeLessThanOrEqual(75);
      }
    }
  });
});

describe('nouveautesManquees', () => {
  const point = (cle: string) => ({ cle, icone: '' });
  const HISTORIQUE: Nouveautes[] = [
    { version: '2.10.0', points: [point('statue'), point('filmer')] },
    { version: '2.9.1', points: [point('filmer'), point('repos')] },
    { version: '2.9.0', points: [point('retour')] },
  ];
  const cles = (vue: string | null) =>
    nouveautesManquees(vue, HISTORIQUE)?.points.map(({ cle }) => cle);

  it('réunit toutes les versions manquées, sans doublon, la plus récente d abord', () => {
    expect(cles('2.9.0')).toEqual(['statue', 'filmer', 'repos']);
    expect(cles('2.0.0')).toEqual(['statue', 'filmer', 'repos', 'retour']);
    expect(nouveautesManquees('2.9.0', HISTORIQUE)).toMatchObject({
      version: '2.10.0',
      depuis: '2.9.0',
    });
  });

  it('ne parle pas de retard quand une seule version manque', () => {
    expect(nouveautesManquees('2.9.1', HISTORIQUE)?.depuis).toBeNull();
  });

  it('ne montre que la dernière version à qui arrive', () => {
    expect(cles(null)).toEqual(['statue', 'filmer']);
  });

  it('se tait quand tout est vu', () => {
    expect(nouveautesManquees('2.10.0', HISTORIQUE)).toBeNull();
  });

  it('range l historique de la plus récente à la plus ancienne', () => {
    const versions = NOUVEAUTES.map(({ version }) => version);
    const triees = [...versions].sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    expect(versions).toEqual(triees);
  });
});
