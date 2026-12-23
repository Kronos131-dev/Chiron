import { describe, expect, it } from 'vitest';
import { eclats } from './lumiere-sur-metal';

describe('eclats', () => {
  it('allume un côté à la fois, sans jamais éteindre le métal', () => {
    expect(eclats(0)).toEqual({ gauche: 0.16, droite: 0.16 });
    expect(eclats(-1)).toEqual({ gauche: 1, droite: 0.16 });
    expect(eclats(1)).toEqual({ gauche: 0.16, droite: 1 });
  });

  it('ne dépasse pas la pleine lumière', () => {
    expect(eclats(4).droite).toBe(1);
  });
});
