/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  type Piece,
  coussinDuCoude,
  jourAutourDe,
  piecesTenues,
  repereDuCoude,
} from '../accessoires';
import { decoder } from '../corps';
import { reglerLesCoussins } from '../coussin';
import { Deroule, harmoniserLeGeste } from '../deroule';
import type { Geste } from '../geste';
import { BancDeMesure, Image, etendue } from '../mesures';
import type { Bloc } from '../peau-d-appui';
import { sellerieDe, toucher } from '../sellerie';
import { LIRE, ecartsAuReleve, lieuDeLOs as os, troisPhases } from './lectures';
import { RELEVES_DES_EPAULES, Releve } from './releves';
import { MOUVEMENTS } from '.';

const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const UNE_IMAGE_SUR = 6;
const LE_LONG_DU_CORPS: Bloc[] = ['bassin', 'flancs', 'haut', 'jambes'];
const LE_VISAGE: Bloc[] = ['tete', 'nuque'];

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

type Exercice = keyof typeof RELEVES_DES_EPAULES;
const EXERCICES = Object.keys(RELEVES_DES_EPAULES) as Exercice[];
const ADOSSES: Exercice[] = ['developpeAssisMachine', 'elevationLateraleMachine'];
const ELEVATIONS: Exercice[] = ['elevationLaterale', 'elevationLateraleMachine'];
const OISEAUX: Exercice[] = ['oiseauPoulie', 'oiseauMachine'];

const mainG = ({ posee }: Image) => posee.mains.G.prise;

describe.each(STATUES)('$statue, épaules', ({ banc }) => {
  const { squelette } = banc;
  const passages = new Map<Exercice, ReturnType<typeof passer>>();

  function passer(exercice: Exercice) {
    const releve: Releve = RELEVES_DES_EPAULES[exercice];
    const images = banc.rejouer(MOUVEMENTS[exercice]);
    const auDepart = mainG(images[0]);
    const phases = troisPhases(images, (image) => mainG(image).distanceTo(auDepart));
    const geste: Geste = harmoniserLeGeste(MOUVEMENTS[exercice], squelette);
    return { releve, images, phases, geste };
  }

  const jouer = (exercice: Exercice) => {
    if (!passages.has(exercice)) passages.set(exercice, passer(exercice));
    return passages.get(exercice)!;
  };

  const quelquesImages = (exercice: Exercice) =>
    jouer(exercice).images.filter((_, rang) => !(rang % UNE_IMAGE_SUR));

  const jourEntre = ({ posee }: Image, pieces: Piece[], blocs: Bloc[]) => {
    const jours = pieces.map(jourAutourDe);
    let jour = Infinity;
    for (const bloc of blocs) {
      squelette.parcourirLaPeau(posee, bloc, (lieu) => {
        for (const jourDe of jours) jour = Math.min(jour, jourDe(lieu));
      });
    }
    return jour;
  };

  const epauleDansLeBuste = (image: Image) => {
    const { position, rotation } = image.posee.os.get('thorax')!;
    return os(image, 'brasHautG')
      .clone()
      .sub(position)
      .applyQuaternion(rotation.clone().invert())
      .add(squelette.pivot('thorax'));
  };
  const auRepos = squelette.auRepos('epaule', 'G');

  describe.each(EXERCICES)('%s', (exercice) => {
    it('suit les angles relevés dans les sources', () => {
      const { releve, phases } = jouer(exercice);
      for (const { ou, lu, ecart } of ecartsAuReleve(releve, phases)) {
        expect(ecart, `${ou} : ${lu.toFixed(1)}`).toBeLessThan(JEU_EN_DEGRES);
      }
    });

    it('ne bouge ni le buste, ni la tête, ni les jambes', () => {
      const { images } = jouer(exercice);
      for (const nom of ['bassin', 'cou', 'tete', 'jambeG', 'jambeD', 'piedG', 'piedD']) {
        for (const axe of ['x', 'y', 'z'] as const) {
          expect(
            etendue(images.map((image) => os(image, nom)[axe])),
            `${nom}, ${axe}`,
          ).toBeLessThan(CENTIMETRE);
        }
      }
    });

    it('lève les deux bras ensemble, à la même hauteur', () => {
      for (const { posee } of jouer(exercice).images) {
        const { G, D } = posee.mains;
        expect(G.prise.x + D.prise.x).toBeCloseTo(0, 3);
        expect(G.prise.y).toBeCloseTo(D.prise.y, 3);
        expect(G.prise.z).toBeCloseTo(D.prise.z, 3);
      }
    });
  });

  it.each(ADOSSES)('%s garde le dos et les fessiers sur la machine', (exercice) => {
    const [assise, dossier] = sellerieDe(MOUVEMENTS[exercice]);
    for (const { posee } of quelquesImages(exercice)) {
      for (const { ecart } of [
        toucher(squelette, posee, dossier, 'haut')!,
        toucher(squelette, posee, assise, 'bassin')!,
      ]) {
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
      }
    }
  });

  describe('au développé assis', () => {
    const exercice = 'developpeAssisMachine';

    it('garde la tête posée sur le dossier', () => {
      const [, dossier] = sellerieDe(MOUVEMENTS[exercice]);
      for (const { posee } of quelquesImages(exercice)) {
        const { ecart } = toucher(squelette, posee, dossier, 'tete')!;
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-1.5 * CENTIMETRE);
      }
    });

    it('part juste au-dessus des épaules et finit au-dessus d’elles', () => {
      const { depart, fin } = jouer(exercice).phases;
      const enBas = mainG(depart).clone().sub(os(depart, 'brasHautG'));
      const enHaut = mainG(fin).clone().sub(os(fin, 'brasHautG'));
      expect(enBas.y).toBeGreaterThan(5 * CENTIMETRE);
      expect(enBas.y).toBeLessThan(18 * CENTIMETRE);
      expect(enHaut.z).toBeGreaterThan(0);
      expect(enHaut.z / enHaut.y).toBeLessThan(Math.tan((12 * Math.PI) / 180));
    });

    it('part épaules basses et laisse monter les omoplates avec les bras', () => {
      const { depart, fin } = jouer(exercice).phases;
      expect(epauleDansLeBuste(depart).y).toBeLessThan(auRepos.y);
      expect(epauleDansLeBuste(fin).y).toBeGreaterThan(auRepos.y + 5 * CENTIMETRE);
    });

    it('garde le levier à sa longueur', () => {
      const { geste, images } = jouer(exercice);
      const [, y, z] = geste.pivot!;
      const longueurs = images.map((image) => Math.hypot(mainG(image).y - y, mainG(image).z - z));
      expect(etendue(longueurs)).toBeLessThan(CENTIMETRE);
    });
  });

  it.each(ELEVATIONS)('%s ne hausse pas les épaules', (exercice) => {
    for (const image of jouer(exercice).images) {
      expect(epauleDansLeBuste(image).y).toBeLessThan(auRepos.y + 2 * CENTIMETRE);
    }
  });

  describe('aux élévations avec haltères', () => {
    const exercice = 'elevationLaterale';

    it('part haltères le long du corps, contre les cuisses, sans y entrer', () => {
      const { depart } = jouer(exercice).phases;
      const haltereSous = mainG(depart).clone().sub(os(depart, 'brasHautG'));
      expect(Math.abs(haltereSous.z)).toBeLessThan(3 * CENTIMETRE);
      const jour = jourEntre(
        depart,
        piecesTenues('halteres', depart.posee.mains),
        LE_LONG_DU_CORPS,
      );
      expect(jour).toBeGreaterThan(0);
      expect(jour).toBeLessThan(3 * CENTIMETRE);
    });

    it('finit coudes et mains à hauteur d’épaules, haltère horizontal', () => {
      const { fin } = jouer(exercice).phases;
      const hauteur = os(fin, 'brasHautG').y;
      expect(Math.abs(mainG(fin).y - hauteur)).toBeLessThan(2 * CENTIMETRE);
      expect(Math.abs(os(fin, 'avantHautG').y - hauteur)).toBeLessThan(2 * CENTIMETRE);
      expect(Math.abs(fin.posee.mains.G.axe.y)).toBeLessThan(0.05);
    });

    it('monte en deux secondes, redescend en deux, et s’arrête à chaque bout', () => {
      const { duree } = new Deroule(jouer(exercice).geste);
      expect(duree).toBeCloseTo(5, 1);
    });
  });

  describe('aux élévations à la machine', () => {
    const exercice = 'elevationLateraleMachine';

    it('pousse avec le coude et l’avant-bras, le bas du bras contre le coussin', () => {
      const { geste, phases } = jouer(exercice);
      for (const image of Object.values(phases)) {
        const coussin = coussinDuCoude(image.posee, 'G', geste.leviers!.horsDuCoude!);
        const avantBras = jourEntre(image, [coussin], ['avantBras']);
        expect(avantBras).toBeLessThan(0);
        expect(avantBras).toBeGreaterThan(-CENTIMETRE);
        expect(jourEntre(image, [coussin], ['bras'])).toBeLessThan(2 * CENTIMETRE);
      }
    });

    it('garde le coussin à l’extérieur du coude', () => {
      const { depart, fin } = jouer(exercice).phases;
      expect(repereDuCoude(depart.posee, 'G').dehors.x).toBeGreaterThan(0.8);
      expect(repereDuCoude(fin.posee, 'G').dehors.y).toBeGreaterThan(0.8);
    });

    it('garde l’avant-bras à plat pendant toute la répétition, sans à-coup de la main', () => {
      const { images } = jouer(exercice);
      const { depart, fin } = jouer(exercice).phases;
      for (const image of images) {
        expect(Math.abs(LIRE.avantBrasSurLHorizon(image, {}))).toBeLessThan(5.2);
        expect(mainG(image).x).toBeGreaterThan(mainG(depart).x - CENTIMETRE);
        expect(mainG(image).x).toBeLessThan(mainG(fin).x + CENTIMETRE);
      }
    });

    it('garde le levier à sa longueur, son axe derrière l’épaule', () => {
      const { geste, images, phases } = jouer(exercice);
      const [x, y, z] = geste.pivot!;
      const longueurs = images.map(({ posee }) => {
        const { de } = coussinDuCoude(posee, 'G', geste.leviers!.horsDuCoude!);
        return Math.hypot(de.x - x, de.y - y);
      });
      expect(etendue(longueurs)).toBeLessThan(1.5 * CENTIMETRE);
      const epaule = os(phases.fin, 'brasHautG');
      expect(z).toBeLessThan(epaule.z - 10 * CENTIMETRE);
      expect(Math.abs(y - epaule.y)).toBeLessThan(6 * CENTIMETRE);
    });
  });

  describe.each(OISEAUX)('%s', (exercice) => {
    it('garde les mains à hauteur d’épaules', () => {
      for (const image of jouer(exercice).images) {
        expect(Math.abs(mainG(image).y - os(image, 'brasHautG').y)).toBeLessThan(2 * CENTIMETRE);
      }
    });

    it('ouvre d’abord les bras et ne serre les omoplates qu’à la fin', () => {
      const { images, phases } = jouer(exercice);
      const [depart, fin] = [phases.depart, phases.fin].map((image) => epauleDansLeBuste(image).z);
      expect(depart).toBeGreaterThan(auRepos.z + 2 * CENTIMETRE);
      expect(fin).toBeLessThan(auRepos.z - 2 * CENTIMETRE);
      const ouverture = (image: Image) => LIRE.devantLesEpaules(image, {});
      const mediane = (ouverture(phases.depart) + ouverture(phases.fin)) / 2;
      const aMiCourse = images.find((image) => ouverture(image) < mediane)!;
      expect(depart - epauleDansLeBuste(aMiCourse).z).toBeLessThan((depart - fin) / 4);
    });
  });

  describe('à la poulie', () => {
    const exercice = 'oiseauPoulie';

    it('règle les poulies à hauteur d’épaules, câbles croisés loin du visage', () => {
      const { geste } = jouer(exercice);
      const [x, y, z] = geste.ancre!;
      expect(x).toBeLessThan(0);
      for (const image of quelquesImages(exercice)) {
        expect(Math.abs(y - os(image, 'brasHautG').y)).toBeLessThan(2 * CENTIMETRE);
        const cable = { de: new Vector3(x, y, z), a: mainG(image), rayon: 0 };
        expect(jourEntre(image, [cable], LE_VISAGE)).toBeGreaterThan(15 * CENTIMETRE);
      }
    });

    it('part mains presque jointes, un pied devant l’autre', () => {
      const { depart } = jouer(exercice).phases;
      expect(mainG(depart).x).toBeLessThan(6 * CENTIMETRE);
      expect(mainG(depart).x).toBeGreaterThan(4 * CENTIMETRE);
      const { G, D } = depart.posee.chevilles;
      expect(Math.abs(G.z - D.z)).toBeGreaterThan(25 * CENTIMETRE);
    });
  });

  describe('à la machine', () => {
    const exercice = 'oiseauMachine';

    it('garde la poitrine contre le coussin', () => {
      const { geste, images } = jouer(exercice);
      const regle = reglerLesCoussins(
        geste,
        images.map(({ posee }) => posee),
        squelette,
      );
      const [, coussin] = sellerieDe(regle);
      for (const { posee } of quelquesImages(exercice)) {
        const ecart = Math.min(
          ...(['haut', 'poitrine'] as const).map(
            (bloc) => toucher(squelette, posee, coussin, bloc)!.ecart,
          ),
        );
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-1.5 * CENTIMETRE);
      }
    });

    it('part bras parallèles et garde le levier à sa longueur', () => {
      const { geste, images, phases } = jouer(exercice);
      expect(Math.abs(mainG(phases.depart).x - os(phases.depart, 'brasHautG').x)).toBeLessThan(
        CENTIMETRE,
      );
      const [x, , z] = geste.pivot!;
      const longueurs = images.map((image) => Math.hypot(mainG(image).x - x, mainG(image).z - z));
      expect(etendue(longueurs)).toBeLessThan(2 * CENTIMETRE);
    });
  });
});
