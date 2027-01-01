/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { Agres, MatieresDesAgres } from './agres';
import { decoder } from './corps';
import { harmoniserLeGeste } from './deroule';
import { BancDeMesure } from './mesures';
import { MOUVEMENTS } from './mouvements';

const CENTIMETRE = 0.01;

describe.each(['achille-v4', 'atalante-v2'])('les machines à deux leviers de %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const banc = new BancDeMesure(decoder(new Uint8Array(octets).buffer));

  it.each([
    'tirageMachineDevantUnBras',
    'rowingBasMachineUnBras',
    'developpeMachineUnBras',
    'developpeAssisMachineUnBras',
  ] as const)("laissent à sa butée le levier qu'aucune main ne tient : %s", (nom) => {
    const geste = harmoniserLeGeste(MOUVEMENTS[nom], banc.squelette);
    const matieres = new MatieresDesAgres();
    const agres = new Agres(geste, 'levier', matieres, banc.squelette);
    const [{ posee }] = banc.rejouer(MOUVEMENTS[nom]);

    agres.suivre(posee);

    const lieux = agres.groupe.children
      .filter((piece) => piece instanceof Mesh && piece.material === matieres.acier)
      .map(({ position }) => position);
    const [aGauche, aDroite] = [1, -1].map((signe) =>
      lieux.filter(({ x }) => x * signe > 0).map((lieu) => lieu.clone().setX(lieu.x * signe)),
    );
    expect(aGauche).toHaveLength(aDroite.length);
    aGauche.forEach((lieu, rang) =>
      expect(lieu.distanceTo(aDroite[rang])).toBeLessThan(2 * CENTIMETRE),
    );
  });
});
