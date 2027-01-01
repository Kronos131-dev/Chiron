/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { decoder } from './corps';
import { BancDeMesure } from './mesures';
import { MOUVEMENTS } from './mouvements';
import { pliDeLaHanche } from './pli-de-la-hanche';

const CENTIMETRE = 0.01;
const DEMI_ROULEAU = 0.2;

describe.each(['achille-v3', 'atalante-v1'])('le pli de la hanche de %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const banc = new BancDeMesure(decoder(new Uint8Array(octets).buffer));

  it('garde le rouleau du hip thrust contre le corps, assis comme debout', () => {
    const ecarts = banc.rejouer(MOUVEMENTS.hipThrustDebout).map(({ posee }) => {
      const { y, z } = pliDeLaHanche(posee, banc.squelette).add(new Vector3(0, 0.012, 0.027));
      const { lieux, bornes } = banc.habiller(posee);
      const peau = (['tronc', 'cuisseG', 'cuisseD'] as const)
        .flatMap((region) => bornes.get(region)!.sommets)
        .map((rang) => new Vector3().fromArray(lieux, rang * 3))
        .filter(({ x }) => Math.abs(x) < DEMI_ROULEAU);
      return Math.min(...peau.map((point) => Math.hypot(point.y - y, point.z - z)));
    });

    expect(Math.min(...ecarts)).toBeGreaterThan(2 * CENTIMETRE);
    expect(Math.max(...ecarts)).toBeLessThan(6.5 * CENTIMETRE);
  });
});
