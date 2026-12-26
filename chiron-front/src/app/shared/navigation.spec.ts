import { describe, expect, it } from 'vitest';
import {
  indexDeLOnglet,
  montreLaNavigation,
  ongletVoisin,
  sectionsDe,
  sectionsHorsOnglet,
} from './navigation';

describe('navigation', () => {
  it.each([
    ['/', 0],
    ['/programme/12/edit', 1],
    ['/session/7?from=journal', 1],
    ['/exercice/44', 1],
    ['/chat', 2],
    ['/fitbit', 3],
    ['/agora', 4],
    ['/profile/alice', 4],
    ['/tresor/alice', 4],
    ['/nutrition', 5],
    ['/profile', -1],
    ['/statistics', -1],
    ['/tresor', -1],
  ])('range %s sous l onglet %i', (url, onglet) => {
    expect(indexDeLOnglet(url)).toBe(onglet);
  });

  it('ne montre les sections qu à la racine de chacune', () => {
    const chemins = sectionsDe('/journal?semaine=3').map((section) => section.chemin);

    expect(chemins).toEqual(['/programme', '/journal', '/bibliotheque']);
    expect(sectionsDe('/programme/12/edit')).toEqual([]);
  });

  it('garde les sections de Progrès, qui n a plus d onglet', () => {
    const chemins = sectionsDe('/tresor').map((section) => section.chemin);

    expect(chemins).toEqual(['/statistics', '/tresor']);
    expect(sectionsHorsOnglet('/statistics')).toBe(true);
    expect(sectionsHorsOnglet('/journal')).toBe(false);
    expect(sectionsHorsOnglet('/agora')).toBe(false);
  });

  it('cache la barre pendant la connexion et l accueil', () => {
    expect(montreLaNavigation('/login')).toBe(false);
    expect(montreLaNavigation('/reset-password?token=abc')).toBe(false);
    expect(montreLaNavigation('/onboarding')).toBe(false);
    expect(montreLaNavigation('/')).toBe(true);
  });

  it('ne glisse vers l onglet voisin que depuis la racine d un onglet', () => {
    expect(ongletVoisin('/programme', 1)).toBe('/chat');
    expect(ongletVoisin('/programme', -1)).toBe('/');
    expect(ongletVoisin('/chat', 1)).toBe('/fitbit');
    expect(ongletVoisin('/fitbit', 1)).toBe('/agora');
    expect(ongletVoisin('/agora', 1)).toBe('/nutrition');
    expect(ongletVoisin('/statistics', 1)).toBeNull();
    expect(ongletVoisin('/', -1)).toBeNull();
    expect(ongletVoisin('/session/7', 1)).toBeNull();
  });

  it('glisse d une page d Olympus à l autre sans en sortir', () => {
    expect(ongletVoisin('/nutrition', 1)).toBe('/nutrition/repas');
    expect(ongletVoisin('/nutrition/repas?ajout=1', -1)).toBe('/nutrition');
    expect(ongletVoisin('/nutrition', -1)).toBeNull();
    expect(ongletVoisin('/nutrition/objectifs', 1)).toBeNull();
  });
});
