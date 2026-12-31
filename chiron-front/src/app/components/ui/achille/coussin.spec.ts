/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { calculerLesCoefficients, corrigerUnPoint } from './chair';
import { decoder } from './corps';
import { HAUTEUR_DE_LA_SELLERIE, reglerLesCoussins } from './coussin';
import { BancDeMesure } from './mesures';
import { MOUVEMENTS } from './mouvements';
import type { CorpsPose, Triplet } from './pose';

const MILLIMETRE = 0.001;
const DEMI_COUSSIN = 0.13;
const HAUTEUR_DU_TRONC = [0.95, 1.5];
const UNE_POSE_SUR = 6;

const MACHINES = [
  ['rowingMachine', 'poitrine'],
  ['rowingHautMachine', 'poitrine'],
  ['rowingBasMachine', 'poitrine'],
  ['rowingYatesMachine', 'poitrine'],
  ['rowingLargeMachine', 'poitrine'],
  ['oiseauMachine', 'poitrine'],
  ['tirageMachineAdosse', 'dos'],
  ['pulloverMachine', 'dos'],
] as const;

describe.each(['achille-v4', 'atalante-v2'])('les coussins réglés pour %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const corps = decoder(new Uint8Array(octets).buffer);
  const banc = new BancDeMesure(corps);
  const { position, skinIndex, skinWeight, region } = corps.peau.attributes;
  const pivots = corps.os.map((nom) => banc.squelette.pivot(nom));
  const buste = Array.from({ length: position.count }, (_, sommet) => sommet).filter(
    (sommet) =>
      Math.abs(position.getX(sommet)) < DEMI_COUSSIN &&
      position.getY(sommet) > HAUTEUR_DU_TRONC[0] &&
      position.getY(sommet) < HAUTEUR_DU_TRONC[1],
  );

  const peauDuBuste = ({ os }: CorpsPose): Vector3[] => {
    const coefficients = new Array<number>(corps.chair.composantes * 4).fill(0);
    calculerLesCoefficients(corps.chair, { os }, coefficients);
    return buste.map((sommet) => {
      const lieu = new Vector3();
      const chair = new Vector3().fromBufferAttribute(position, sommet);
      corrigerUnPoint(corps.chair, coefficients, { sommet, region: region.getX(sommet) }, chair);
      for (let k = 0; k < 4; k++) {
        const poids = skinWeight.getComponent(sommet, k);
        if (!poids) continue;
        const rang = skinIndex.getComponent(sommet, k);
        const place = os.get(corps.os[rang])!;
        const point = chair.clone().sub(pivots[rang]);
        lieu.addScaledVector(point.applyQuaternion(place.rotation).add(place.position), poids);
      }
      return lieu;
    });
  };

  const videEntre = (points: Vector3[], de: Triplet, a: Triplet, dehors: 1 | -1): number => {
    const pied = new Vector3(...de);
    const axe = new Vector3(...a).sub(pied);
    const longueur = axe.length();
    axe.normalize();
    const versLeCorps = new Vector3(0, axe.z, -axe.y).multiplyScalar(dehors);
    const enFace = points
      .map((point) => point.clone().sub(pied))
      .filter((point) => point.dot(axe) > 0 && point.dot(axe) < longueur);
    return Math.min(...enFace.map((point) => point.dot(versLeCorps))) - HAUTEUR_DE_LA_SELLERIE / 2;
  };

  it.each(MACHINES)('touchent le buste sans y entrer : %s', (nom, contre) => {
    const geste = MOUVEMENTS[nom];
    const posees = banc.rejouer(geste).map(({ posee }) => posee);

    const { decor } = reglerLesCoussins(geste, posees, banc.squelette);

    const coussin = decor!.find((piece) => piece.type === 'banc' && piece.contre === contre)!;
    expect(coussin.type).toBe('banc');
    if (coussin.type !== 'banc') return;
    const vides = posees
      .filter((_, rang) => rang % UNE_POSE_SUR === 0)
      .map((posee) =>
        videEntre(peauDuBuste(posee), coussin.de, coussin.a, contre === 'poitrine' ? 1 : -1),
      );
    expect(Math.min(...vides)).toBeLessThan(5 * MILLIMETRE);
    expect(Math.min(...vides)).toBeGreaterThan(-15 * MILLIMETRE);
  });
});
