import { describe, expect, it } from 'vitest';
import {
  Aliment,
  Recette,
  fibresPartielles,
  lignesDUnePortion,
  macrosPour,
  momentPour,
  quantiteHabituelle,
  sommeDesMacros,
  unitesPour,
} from './nutrition';

const aliment = (nom: string, portionG: number | null = null): Aliment => ({
  id: 1,
  nom,
  source: 'CIQUAL',
  personnel: false,
  portionG,
  kcal: 100,
  proteines: 10,
  glucides: 10,
  lipides: 1,
});

describe('unitesPour', () => {
  it("pèse la cuillère selon l'aliment", () => {
    const cuillere = (nom: string) =>
      unitesPour(aliment(nom)).find(({ unite }) => unite === 'CAS')?.grammes;

    expect(cuillere("Huile d'olive")).toBe(13.5);
    expect(cuillere('Farine de blé')).toBe(9);
    expect(cuillere('Lait demi-écrémé')).toBe(15);
  });

  it.each(['Oeuf cru', 'Œufs frais'])('compte « %s » à la pièce', (nom) => {
    expect(quantiteHabituelle(aliment(nom))).toEqual({
      quantiteG: 50,
      unite: 'PIECE',
      quantite: 1,
    });
  });

  it('ne prend pas le bœuf pour un œuf', () => {
    expect(quantiteHabituelle(aliment('Bœuf, steak')).unite).toBe('G');
  });

  it('propose la portion du produit quand il en déclare une', () => {
    expect(quantiteHabituelle(aliment('Skyr', 150))).toEqual({
      quantiteG: 150,
      unite: 'PORTION',
      quantite: 1,
    });
  });
});

describe('lignesDUnePortion', () => {
  it('ramène chaque ingrédient à une portion', () => {
    const recette = {
      portions: 4,
      ingredients: [{ aliment: aliment('Riz blanc, cru'), quantiteG: 320 }],
    } as Recette;

    expect(lignesDUnePortion(recette)[0].quantite.quantiteG).toBe(80);
  });
});

describe('momentPour', () => {
  it.each([
    [8, 'PETIT_DEJEUNER'],
    [12, 'DEJEUNER'],
    [16, 'COLLATION'],
    [20, 'DINER'],
  ])('à %i h, propose %s', (heure, moment) => {
    expect(momentPour(new Date(2026, 0, 5, heure))).toBe(moment);
  });
});

describe('fibres', () => {
  const pois = { kcal: 80, proteines: 5, glucides: 14, lipides: 0.4, fibres: 5 };
  const plat = { kcal: 150, proteines: 8, glucides: 14, lipides: 7, fibres: null };

  it('additionne ce qui est connu et signale ce qui manque', () => {
    expect(sommeDesMacros([macrosPour(pois, 200), macrosPour(plat, 300)]).fibres).toBe(10);
    expect(fibresPartielles([pois, plat])).toBe(true);
    expect(fibresPartielles([pois])).toBe(false);
  });

  it('reste inconnue quand rien ne la donne', () => {
    expect(sommeDesMacros([plat]).fibres).toBeNull();
  });
});
