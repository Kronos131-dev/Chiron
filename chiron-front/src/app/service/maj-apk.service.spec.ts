import { describe, expect, it } from 'vitest';
import { estPlusRecente } from './maj-apk.service';

describe('estPlusRecente', () => {
  it.each([
    ['android-v1.120', '119', true],
    ['android-v1.120', '120', false],
    ['android-v1.99', '100', false],
    ['v2.0', '1', false],
    ['android-v1.120-beta', '1', false],
  ])('%s face à la version %s installée : %s', (etiquette, installee, attendu) => {
    expect(estPlusRecente(etiquette, installee)).toBe(attendu);
  });
});
