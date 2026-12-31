import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { enfoncement, Obstacle, repousser } from './volumes';

const CUISSE: Obstacle = {
  de: new Vector3(0, 0, 0),
  a: new Vector3(0, 0, 0.5),
  rayons: [0.1, 0.1],
};

describe('les volumes du corps', () => {
  it('laisse en place un point déjà dehors', () => {
    const point = new Vector3(0, 0.2, 0.2);
    repousser(point, CUISSE, 0.01);
    expect(point.toArray()).toEqual([0, 0.2, 0.2]);
  });

  it('ressort par le côté le plus proche quand rien ne dit où est le dehors', () => {
    const point = new Vector3(0, -0.02, 0.2);
    repousser(point, CUISSE, 0.01);
    expect(point.y).toBeCloseTo(-0.11);
  });

  it('fait remonter la jupe par-dessus la cuisse, même prise par-dessous', () => {
    const point = new Vector3(0.03, -0.02, 0.2);
    repousser(point, CUISSE, 0.01, new Vector3(0, 1, 0.4));
    expect(point.y).toBeGreaterThan(0);
    expect(Math.hypot(point.x, point.y)).toBeCloseTo(0.11);
  });

  it('sort droit devant par le bout, au lieu de partir de côté', () => {
    const point = new Vector3(0.03, 0, -0.05);
    repousser(point, CUISSE, 0.01, new Vector3(0.1, 0, -1));
    expect(point.length()).toBeCloseTo(0.11);
    expect(point.x).toBeLessThan(0.05);
  });

  it('mesure de combien une étoffe cousue près du corps entre dans un volume', () => {
    expect(enfoncement(new Vector3(0, 0.08, 0.2), CUISSE, 0.01)).toBeCloseTo(0.03);
    expect(enfoncement(new Vector3(0, 0.3, 0.2), CUISSE, 0.01)).toBe(0);
  });
});
