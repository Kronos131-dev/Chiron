import { Dialog } from '@angular/cdk/dialog';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { NOUVEAUTES } from '../shared/nouveautes';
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
    expect(popup?.textContent).toContain(NOUVEAUTES.version);
    expect(popup?.querySelectorAll('li')).toHaveLength(NOUVEAUTES.points.length);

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
    expect(NOUVEAUTES.points.length).toBeGreaterThan(0);
    expect(NOUVEAUTES.points.length).toBeLessThanOrEqual(4);
    for (const { cle } of NOUVEAUTES.points) {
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
