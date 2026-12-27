import { describe, expect, it } from 'vitest';
import { DISQUES_D_HALTERE, disquesParCote, supportDe } from './charge';

const poids = (charge: number | null, barre = 20) =>
  disquesParCote(charge, barre).map((disque) => disque.poids);

describe('disques par côté', () => {
  it('charge du plus lourd au plus léger', () => {
    expect(poids(142.5)).toEqual([25, 25, 10, 1.25]);
  });

  it('laisse la barre vide quand la charge ne la dépasse pas', () => {
    expect(poids(20)).toEqual([]);
    expect(poids(null)).toEqual([]);
  });

  it('tient compte du poids de la barre choisie', () => {
    expect(poids(60, 10)).toEqual([25]);
  });

  it("s'arrête au disque le plus proche quand la charge ne tombe pas juste", () => {
    expect(poids(81)).toEqual([25, 5]);
  });
});

describe("disques d'haltère", () => {
  const parCote = (charge: number, manche = 2) =>
    disquesParCote(charge, manche, DISQUES_D_HALTERE).map((disque) => disque.poids);

  it.each([
    [10, [2, 2]],
    [14, [5, 1]],
    [22.5, [10, 0.25]],
    [2, []],
  ])('%s kg se compose juste avec un manche de 2 kg', (charge, attendus) => {
    expect(parCote(charge)).toEqual(attendus);
  });

  it('tombe juste sur toutes les charges de 2 à 60 kg, par pas de 0,5 kg', () => {
    for (let charge = 2; charge <= 60; charge += 0.5) {
      const total = 2 + 2 * parCote(charge).reduce((somme, poids) => somme + poids, 0);
      expect(total).toBe(charge);
    }
  });

  it('ne charge ni les machines ni les kettlebells', () => {
    expect(supportDe('HALTERES')?.usuel).toBe(2);
    expect(supportDe('KETTLEBELL')).toBeNull();
    expect(supportDe('MACHINE')).toBeNull();
    expect(supportDe(null)).toBeNull();
  });
});
