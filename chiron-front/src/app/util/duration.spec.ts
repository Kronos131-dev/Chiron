import { describe, expect, it } from 'vitest';
import { chronometre } from './duration';

describe('chronometre', () => {
  it.each([
    [0, '00:00'],
    [65.9, '01:05'],
    [3600, '1:00:00'],
    [4325, '1:12:05'],
    [-4, '00:00'],
  ])('écrit %d secondes', (secondes, attendu) => {
    expect(chronometre(secondes)).toBe(attendu);
  });
});
