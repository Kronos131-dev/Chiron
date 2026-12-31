import { describe, expect, it } from 'vitest';
import { indexer, normaliser, rechercher } from './recherche';

const trouver = (saisie: string) => rechercher(FICHES, saisie).map(({ element }) => element);

const FICHES = [
  indexer('Traction', ['Traction', 'Pull-up'], ['Tractions pronation']),
  indexer('Développé couché', ['Développé couché à la barre', 'Barbell bench press'], ['Bench']),
  indexer('Développé incliné', ['Développé incliné aux haltères', 'Incline dumbbell press'], []),
  indexer('Curl marteau', ['Curl marteau', 'Hammer curl'], []),
];

describe('recherche', () => {
  it('ignore les accents, la casse et la ponctuation', () => {
    expect(normaliser('  Développé—Couché ! ')).toBe('developpe couche');
    expect(trouver('DEVELOPPE COUCHE')[0]).toBe('Développé couché');
  });

  it("accepte les mots dans n'importe quel ordre", () => {
    expect(trouver('marteau curl')).toEqual(['Curl marteau']);
  });

  it('trouve par le nom anglais et par un alias', () => {
    expect(trouver('hammer')).toEqual(['Curl marteau']);
    expect(trouver('bench')[0]).toBe('Développé couché');
  });

  it('dit par quels noms une fiche a été trouvée, le plus proche en tête', () => {
    expect(rechercher(FICHES, 'pronation')[0].noms).toEqual(['Tractions pronation']);
    expect(rechercher(FICHES, 'bench')[0].noms).toEqual(['Bench', 'Barbell bench press']);
    expect(rechercher(FICHES, 'pull pronation')[0].noms).toEqual([]);
  });

  it('pardonne une faute de frappe, y compris deux lettres inversées', () => {
    expect(trouver('tractoin')).toEqual(['Traction']);
    expect(trouver('martea')).toEqual(['Curl marteau']);
  });

  it('ne rend rien quand un mot ne correspond à aucune fiche', () => {
    expect(trouver('curl planche')).toEqual([]);
  });

  it("garde l'ordre d'origine quand rien n'est cherché", () => {
    expect(trouver(' ')).toHaveLength(FICHES.length);
    expect(trouver(' ')[0]).toBe('Traction');
  });
});
