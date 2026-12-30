/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import type { Muscle } from '../../../shared/statue';
import { decoder } from './corps';

const ETOFFE = 1;
const VIVE = 0.6;
const DERRIERE = -0.08;
const DEVANT = 0.06;

const lire = (statue: string) =>
  decoder(new Uint8Array(readFileSync(`public/images/achille/${statue}.bin`)).buffer);

function lieuxAllumes(forme: BufferGeometry, muscles: Muscle[], muscle: Muscle): number[] {
  const { position, matiere, forces, muscles: rangs } = forme.attributes;
  return Array.from({ length: position.count }, (_, i) => i)
    .filter((i) => Math.round(matiere.getX(i)) === ETOFFE)
    .filter((i) =>
      [0, 1].some(
        (place) =>
          forces.getComponent(i, place) > VIVE && muscles[rangs.getComponent(i, place)] === muscle,
      ),
    )
    .map((i) => position.getZ(i));
}

describe.each(['achille-v4', 'atalante-v2'])('la lueur sous la jupe de %s', (statue) => {
  const { parures, muscles } = lire(statue);
  const jupe = parures.find(({ ancre }) => ancre === 'bassin')!.geometrie;

  it('montre les fessiers derrière, jamais devant', () => {
    const lieux = lieuxAllumes(jupe, muscles, 'FESSIERS');
    expect(Math.min(...lieux)).toBeLessThan(DERRIERE);
    expect(Math.max(...lieux)).toBeLessThan(DEVANT);
  });

  it('montre les quadriceps devant, jamais derrière', () => {
    const lieux = lieuxAllumes(jupe, muscles, 'QUADRICEPS');
    expect(Math.max(...lieux)).toBeGreaterThan(DEVANT);
    expect(Math.min(...lieux)).toBeGreaterThan(DERRIERE);
  });
});

describe('la lueur sous le bandeau d’Atalante', () => {
  const { peau, muscles } = lire('atalante-v2');

  it('montre le dos', () => {
    expect(lieuxAllumes(peau, muscles, 'DOS').length).toBeGreaterThan(100);
  });

  it('laisse la poitrine éteinte', () => {
    expect(lieuxAllumes(peau, muscles, 'PECTORAUX')).toEqual([]);
  });
});
