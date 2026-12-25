/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { MUSCLES } from '../../../shared/statue';
import { calculerLesCoefficients } from './chair';
import { Contraction } from './contraction';
import { Corps, decoder } from './corps';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { debout, mainsDerriereLaTete } from './mouvements/postures';
import { Squelette } from './pose';

describe("le corps d'Achille", () => {
  let corps: Corps;
  let squelette: Squelette;

  beforeAll(() => {
    const octets = readFileSync('public/images/achille/achille-v1.bin');
    corps = decoder(new Uint8Array(octets).buffer);
    squelette = new Squelette(corps);
  });

  it('est symétrique et ne pointe que des sommets existants', () => {
    const position = corps.peau.getAttribute('position');
    const moitie = position.count / 2;
    expect(position.getX(moitie + 10)).toBeCloseTo(-position.getX(10), 6);
    expect(position.getY(moitie + 10)).toBeCloseTo(position.getY(10), 6);
    const faces = corps.peau.getIndex()!;
    let plusHaut = 0;
    for (let i = 0; i < faces.count; i++) plusHaut = Math.max(plusHaut, faces.getX(i));
    expect(plusHaut).toBeLessThan(position.count);
  });

  it('oriente chaque point par une normale de longueur 1', () => {
    const normale = corps.peau.getAttribute('normal');
    const longueurs = Array.from({ length: normale.count }, (_, i) =>
      Math.hypot(normale.getX(i), normale.getY(i), normale.getZ(i)),
    );
    expect(longueurs.every((longueur) => Math.abs(longueur - 1) < 1e-4)).toBe(true);
  });

  it('donne au dessous du pied un vrai relief, sans fente ni sommet perdu', () => {
    const position = corps.peau.getAttribute('position');
    const normale = corps.peau.getAttribute('normal');
    const faces = corps.peau.getIndex()!;
    const dessous = new Set<number>();
    for (let i = 0; i < faces.count; i++) {
      const sommet = faces.getX(i);
      if (position.getY(sommet) < corps.sol + 0.012 && normale.getY(sommet) < -0.7) {
        dessous.add(sommet);
      }
    }
    expect(dessous.size).toBeGreaterThan(1000);
    const hauteurs = [...dessous].map((sommet) => position.getY(sommet) - corps.sol);
    expect(Math.min(...hauteurs)).toBeGreaterThan(-0.008);
    expect(Math.max(...hauteurs)).toBeGreaterThan(0.003);
  });

  it('attache la plante du pied aux seuls os du pied', () => {
    const position = corps.peau.getAttribute('position');
    const [os, poids] = ['skinIndex', 'skinWeight'].map((nom) => corps.peau.getAttribute(nom));
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > corps.sol + 0.005) continue;
      const cote = position.getX(i) > 0 ? 'G' : 'D';
      for (let k = 0; k < 4; k++) {
        if (poids.getComponent(i, k) < 0.02) continue;
        expect([`pied${cote}`, `orteils${cote}`]).toContain(corps.os[os.getComponent(i, k)]);
      }
    }
  });

  it("ne connaît que les muscles de l'app", () => {
    expect(corps.muscles.every((muscle) => MUSCLES.includes(muscle))).toBe(true);
  });

  it('prend chaque pose de chaque geste sans valeur aberrante', () => {
    for (const nom of Object.keys(MOUVEMENTS) as NomDeGeste[]) {
      const poses = squelette.harmoniser(MOUVEMENTS[nom].cles.map(({ pose }) => pose));
      for (const pose of poses.map((brute) => squelette.poser(brute))) {
        const valeurs = [...pose.os.values()].flatMap(({ position, rotation }) => [
          ...position.toArray(),
          ...rotation.toArray(),
        ]);
        expect(valeurs.every(Number.isFinite), nom).toBe(true);
        const correctifs = new Array<number>(corps.chair.composantes * 4).fill(NaN);
        calculerLesCoefficients(corps.chair, pose, correctifs);
        expect(correctifs.every(Number.isFinite), nom).toBe(true);
      }
    }
  });

  it.each([
    ['curl', 'BICEPS'],
    ['squat', 'MOLLETS'],
    ['legCurlAllonge', 'ISCHIO_JAMBIERS'],
    ['traction', 'DOS'],
    ['developpeCouche', 'PECTORAUX'],
    ['extensionJambes', 'QUADRICEPS'],
  ] as const)('contracte dans %s le muscle %s pendant sa course', (geste, muscle) => {
    const contraction = new Contraction(squelette, corps.muscles);
    const poses = squelette
      .harmoniser(MOUVEMENTS[geste].cles.map(({ pose }) => pose))
      .map((pose) => squelette.poser(pose));
    contraction.mesurer(poses);
    const mesures = poses.map((pose) => contraction.contraction(muscle, 'D', pose));
    expect(Math.min(...mesures)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...mesures)).toBeGreaterThan(0.6);
    expect(Math.max(...mesures)).toBeLessThanOrEqual(1);
  });

  it('garde les mains croisées sur le crâne quand la tête descend', () => {
    const surLeCrane = (tete: number) => {
      const { os, mains } = squelette.poser(
        debout({ tete, dos: tete, bras: mainsDerriereLaTete([1, 0.1, 0]) }),
      );
      const { position, rotation } = os.get('tete')!;
      return mains.G.poignet.clone().sub(position).applyQuaternion(rotation.clone().invert());
    };
    expect(surLeCrane(40).distanceTo(surLeCrane(0))).toBeLessThan(0.005);
  });

  it('raccourcit le biceps quand le coude se plie', () => {
    const contraction = new Contraction(squelette, corps.muscles);
    const poses = squelette
      .harmoniser(MOUVEMENTS.curl.cles.map(({ pose }) => pose))
      .map((pose) => squelette.poser(pose));
    contraction.mesurer(poses);
    const flexion = (rang: number) =>
      poses[rang].os.get('avantHautD')!.position.y - poses[rang].mains.D.poignet.y;
    const plie = flexion(0) < flexion(1) ? 0 : 1;
    expect(contraction.contraction('BICEPS', 'D', poses[plie])).toBeGreaterThan(
      contraction.contraction('BICEPS', 'D', poses[1 - plie]),
    );
  });
});
