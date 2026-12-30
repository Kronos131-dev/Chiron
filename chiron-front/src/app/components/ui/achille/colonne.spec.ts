/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { MathUtils, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { decoder } from './corps';
import { Deroule, harmoniserLeGeste } from './deroule';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { CorpsPose, Cote, Squelette } from './pose';

const IMAGES = 24;
const EN_BOUGEANT = 4;
const SANS_BOUGER = 0.5;
const DOS_ARRONDI = 20;
const CENTIMETRE = 0.01;
const COUDE_CALE = 3 * CENTIMETRE;
const UN_SOMMET_SUR = 3;
const TOUT_UN_GESTE_MS = 20_000;

describe.each(['achille-v4', 'atalante-v2'])('la colonne de %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const corps = decoder(new Uint8Array(octets).buffer);
  const squelette = new Squelette(corps);

  const rejouer = (nom: NomDeGeste): CorpsPose[] => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    return Array.from({ length: IMAGES }, (_, rang) =>
      squelette.poser(deroule.poseA((deroule.duree * rang) / IMAGES)),
    );
  };

  const flexionDuDos = ({ os }: CorpsPose): Quaternion =>
    os.get('bassin')!.rotation.clone().invert().multiply(os.get('thorax')!.rotation);

  const mouvementDuDos = (nom: NomDeGeste): number => {
    const flexions = rejouer(nom).map(flexionDuDos);
    const ecarts = flexions.flatMap((une) => flexions.map((autre) => une.angleTo(autre)));
    return MathUtils.radToDeg(Math.max(...ecarts));
  };

  const avanceeDeLEpaule = (cote: Cote) => (pose: CorpsPose) => {
    const { position, rotation } = pose.os.get('bassin')!;
    return pose.os
      .get(`brasHaut${cote}`)!
      .position.clone()
      .sub(position)
      .applyQuaternion(rotation.clone().invert()).z;
  };

  it.each<NomDeGeste>([
    'rowingUnBras',
    'rowingSuspenduUnBras',
    'developpePoulieUnBras',
    'epauleDeveloppeUnBras',
    'developpeUnBras',
    'developpeAlterne',
    'rowingMachine',
  ])('plie et tourne quand les bras travaillent dans %s', (nom) => {
    expect(mouvementDuDos(nom)).toBeGreaterThan(EN_BOUGEANT);
  });

  it.each<NomDeGeste>([
    'pallof',
    'plancheLaterale',
    'chienOiseau',
    'curlUnBras',
    'curlBarre',
    'curlConcentration',
    'squat',
  ])('reste gainée dans %s', (nom) => {
    expect(mouvementDuDos(nom)).toBeLessThan(SANS_BOUGER);
  });

  it('recule l’épaule du bras qui tire', () => {
    const avancees = rejouer('rowingSuspenduUnBras').map((pose) => ({
      travaille: avanceeDeLEpaule('G')(pose),
      attend: avanceeDeLEpaule('D')(pose),
    }));
    const [depart, tire] = [avancees[0], avancees[Math.floor(IMAGES * 0.45)]];
    const ouverture = ({ travaille, attend }: typeof depart) => attend - travaille;
    expect(ouverture(tire) - ouverture(depart)).toBeGreaterThan(5 * CENTIMETRE);
  });

  it('s’arrondit au curl concentré', () => {
    const [pose] = rejouer('curlConcentration');
    const hautDuDos = new Vector3(0, 1, 0).applyQuaternion(flexionDuDos(pose));
    expect(MathUtils.radToDeg(Math.atan2(hautDuDos.z, hautDuDos.y))).toBeGreaterThan(DOS_ARRONDI);
  });

  describe('au curl concentré', () => {
    const { position, skinIndex, skinWeight } = corps.peau.attributes;
    const pivots = corps.os.map((nom) => squelette.pivot(nom));

    const sommetsDe = (region: RegExp) => {
      const sommets: number[] = [];
      for (let sommet = 0; sommet < position.count; sommet += UN_SOMMET_SUR) {
        const poids = [0, 1, 2, 3].map((rang) => skinWeight.getComponent(sommet, rang));
        const dominant = skinIndex.getComponent(sommet, poids.indexOf(Math.max(...poids)));
        if (region.test(corps.os[dominant])) sommets.push(sommet);
      }
      return sommets;
    };

    const peauPosee = ({ os }: CorpsPose, sommet: number) => {
      const lieu = new Vector3();
      for (let rang = 0; rang < 4; rang++) {
        const numero = skinIndex.getComponent(sommet, rang);
        const { position: place, rotation } = os.get(corps.os[numero])!;
        const point = new Vector3().fromBufferAttribute(position, sommet).sub(pivots[numero]);
        lieu.addScaledVector(
          point.applyQuaternion(rotation).add(place),
          skinWeight.getComponent(sommet, rang),
        );
      }
      return lieu;
    };

    it.each<[NomDeGeste, Cote[]]>([
      ['curlConcentration', ['G']],
      ['curlConcentrationBarre', ['G', 'D']],
    ])(
      'cale le coude contre la cuisse dans %s',
      (nom, cotes) => {
        const poses = rejouer(nom);
        for (const cote of cotes) {
          const cuisse = sommetsDe(new RegExp(`^(cuisse(Haut|Bas)|genou)${cote}`));
          const coude = sommetsDe(new RegExp(`^(brasBas|coude|avantHaut)${cote}`));
          for (const pose of [poses[0], poses[Math.floor(IMAGES * 0.4)]]) {
            const surLaCuisse = cuisse.map((sommet) => peauPosee(pose, sommet));
            const ecarts = coude.map((sommet) => {
              const point = peauPosee(pose, sommet);
              return Math.min(...surLaCuisse.map((autre) => autre.distanceTo(point)));
            });
            expect(Math.min(...ecarts)).toBeLessThan(COUDE_CALE);
          }
        }
      },
      TOUT_UN_GESTE_MS,
    );
  });
});
