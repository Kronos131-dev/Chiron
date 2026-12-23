import { describe, expect, it } from 'vitest';
import { disquesParCote } from './charge';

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
