import { describe, expect, it } from 'vitest';
import { indexer, normaliser, rechercher } from './recherche';

const FICHES = [
  indexer('Traction', ['Traction', 'Pull-up'], ['Tractions pronation']),
  indexer('Développé couché', ['Développé couché à la barre', 'Barbell bench press'], ['Bench']),
  indexer('Développé incliné', ['Développé incliné aux haltères', 'Incline dumbbell press'], []),
  indexer('Curl marteau', ['Curl marteau', 'Hammer curl'], []),
];

describe('recherche', () => {
  it('ignore les accents, la casse et la ponctuation', () => {
    expect(normaliser('  Développé—Couché ! ')).toBe('developpe couche');
    expect(rechercher(FICHES, 'DEVELOPPE COUCHE')[0]).toBe('Développé couché');
  });

  it("accepte les mots dans n'importe quel ordre", () => {
    expect(rechercher(FICHES, 'marteau curl')).toEqual(['Curl marteau']);
  });

  it('trouve par le nom anglais et par un alias', () => {
    expect(rechercher(FICHES, 'hammer')).toEqual(['Curl marteau']);
    expect(rechercher(FICHES, 'bench')[0]).toBe('Développé couché');
  });

  it('pardonne une faute de frappe, y compris deux lettres inversées', () => {
    expect(rechercher(FICHES, 'tractoin')).toEqual(['Traction']);
    expect(rechercher(FICHES, 'martea')).toEqual(['Curl marteau']);
  });

  it('ne rend rien quand un mot ne correspond à aucune fiche', () => {
    expect(rechercher(FICHES, 'curl planche')).toEqual([]);
  });

  it("garde l'ordre d'origine quand rien n'est cherché", () => {
    expect(rechercher(FICHES, ' ')).toHaveLength(FICHES.length);
    expect(rechercher(FICHES, ' ')[0]).toBe('Traction');
  });
});
