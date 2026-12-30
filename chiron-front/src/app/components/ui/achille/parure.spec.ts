/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { decoder } from './corps';
import { Deroule, harmoniserLeGeste } from './deroule';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { Parure } from './parure';
import { Squelette } from './pose';

const SHORT = 6;
const IMAGES = 40;
const CENTIMETRE = 0.01;
const TOUT_UN_GESTE_MS = 20_000;

describe.each(['achille-v2', 'atalante-v1'])('la jupe de %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const corps = decoder(new Uint8Array(octets).buffer);
  const squelette = new Squelette(corps);
  const jupe = corps.parures.find(({ os }) => os.some((nom) => nom.startsWith('pan')))!;

  const basDuShort = () => {
    const { position, matiere } = corps.peau.attributes;
    let bas = Infinity;
    for (let sommet = 0; sommet < position.count; sommet++) {
      if (Math.round(matiere.getX(sommet)) === SHORT) bas = Math.min(bas, position.getY(sommet));
    }
    return bas;
  };

  const jouer = (nom: NomDeGeste) => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    const intervalle = deroule.duree / IMAGES;
    const poses = Array.from({ length: IMAGES }, (_, rang) =>
      squelette.poser(deroule.poseA(rang * intervalle)),
    );
    const parure = new Parure(jupe, squelette);
    parure.installer([poses[0]], 0, [null]);
    return poses.map((pose) => {
      parure.suivre(pose, intervalle);
      return { pose, pans: parure.os.map(({ matrixWorld }) => matrixWorld.clone()) };
    });
  };

  const lieu = (pan: Matrix4) => new Vector3().setFromMatrixPosition(pan);
  const nomsDesPans = Object.keys(jupe.chaines);
  const bouts = (pans: Matrix4[]) =>
    nomsDesPans.map((nom) => {
      const [ceinture, ourlet] = [0, 3].map((rang) => lieu(pans[jupe.os.indexOf(`${nom}${rang}`)]));
      return ourlet.sub(ceinture).normalize();
    });

  it('porte un short opaque dessous', () => {
    expect(basDuShort()).toBeLessThan(0.8);
  });

  it('descend plus bas que le short', () => {
    jupe.geometrie.computeBoundingBox();
    const basDeLaJupe = jupe.geometrie.boundingBox!.min.y;
    expect(basDuShort() - basDeLaJupe).toBeGreaterThan(2 * CENTIMETRE);
  });

  it(
    'ne se retourne jamais, même la tête en bas',
    () => {
      for (const { pose, pans } of jouer('pompePoirier')) {
        const { rotation } = pose.os.get('bassin')!;
        const versLesPieds = new Vector3(0, -1, 0).applyQuaternion(rotation);
        for (const pan of bouts(pans)) expect(pan.dot(versLesPieds)).toBeGreaterThan(0);
      }
    },
    TOUT_UN_GESTE_MS,
  );

  it(
    'se pose sur les cuisses au plus bas du squat',
    () => {
      const images = jouer('squat');
      const { pose, pans } = images[Math.floor(IMAGES / 2)];
      const hanche = pose.os.get('cuisseHautG')!.position;
      const genou = pose.os.get('jambeG')!.position;
      const tissuLibre = pans.filter((_, rang) => /^pan\d+_[1-9]$/.test(jupe.os[rang]));
      const surLaCuisse = tissuLibre.map(lieu).flatMap((point) => {
        const part = (point.z - hanche.z) / (genou.z - hanche.z);
        const axe = hanche.clone().lerp(genou, part);
        const dessus = part > 0.3 && part < 1 && Math.abs(point.x - axe.x) < 5 * CENTIMETRE;
        return dessus ? [point.y - axe.y] : [];
      });
      expect(surLaCuisse.length).toBeGreaterThan(0);
      expect(Math.min(...surLaCuisse)).toBeGreaterThan(5 * CENTIMETRE);
    },
    TOUT_UN_GESTE_MS,
  );
});
