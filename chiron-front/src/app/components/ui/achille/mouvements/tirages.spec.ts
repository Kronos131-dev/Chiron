/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { type Accessoire, jourAutourDe, piecesTenues } from '../accessoires';
import { decoder } from '../corps';
import { harmoniserLeGeste } from '../deroule';
import { type Endroit, niveauDe } from '../developper-la-barre';
import { BancDeMesure, Image, etendue, flexionDuCoude } from '../mesures';
import type { Bloc } from '../peau-d-appui';
import { type ReleveDuTirage, jourEntre } from '../tirer';
import { axeDuBuste, ecartsAuReleve, lieuDeLOs as os, troisPhases } from './lectures';
import {
  POULIE_LARGE,
  POULIE_NEUTRE,
  POULIE_TRIANGLE,
  RELEVES_DES_TIRAGES,
  ROWING_ASSIS_A_LA_POULIE,
  ROWING_AUX_HALTERES,
  ROWING_BAS,
  ROWING_HAUT,
  ROWING_LARGE,
  ROWING_NEUTRE,
  ROWING_YATES,
  Releve,
  TBAR_ALLONGE,
  TIRAGE_ADOSSE,
  TIRAGE_CLASSIQUE,
  TIRAGE_DEVANT,
} from './releves';
import { MOUVEMENTS } from '.';

const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const DEVANT_DU_CORPS: Bloc[] = ['poitrine', 'haut', 'reins', 'bassin', 'flancs'];
const UNE_IMAGE_SUR = 6;
const LES_DEUX_POINGS = 2;
const AU_CABLE: Accessoire[] = ['barre', 'poignees', 'triangle'];

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

type Exercice = keyof typeof RELEVES_DES_TIRAGES;

const TIRES: Record<Exercice, ReleveDuTirage> = {
  tirageVertical: POULIE_LARGE,
  tirageNeutre: POULIE_NEUTRE,
  tirageTriangle: POULIE_TRIANGLE,
  rowingHautMachine: ROWING_HAUT,
  tirageMachineDevant: TIRAGE_DEVANT,
  tirageMachine: TIRAGE_CLASSIQUE,
  tirageMachineAdosse: TIRAGE_ADOSSE,
  tirageHorizontal: ROWING_ASSIS_A_LA_POULIE,
  tirageHorizontalSureleve: ROWING_ASSIS_A_LA_POULIE,
  rowingMachine: ROWING_NEUTRE,
  rowingBasMachine: ROWING_BAS,
  rowingYatesMachine: ROWING_YATES,
  rowingLargeMachine: ROWING_LARGE,
  rowingTBarAllonge: TBAR_ALLONGE,
  rowingHalteres: ROWING_AUX_HALTERES,
};
const EXERCICES = Object.keys(TIRES) as Exercice[];

const quiFinit = (...types: ReleveDuTirage['arrivee']['type'][]) =>
  EXERCICES.filter((exercice) => types.includes(TIRES[exercice].arrivee.type));

const EN_HAUT: Exercice[] = [
  'tirageVertical',
  'tirageNeutre',
  'tirageTriangle',
  'rowingHautMachine',
  'tirageMachineDevant',
  'tirageMachine',
  'tirageMachineAdosse',
];
const EN_RAMANT = EXERCICES.filter((exercice) => !EN_HAUT.includes(exercice));
const AUX_LEVIERS = EXERCICES.filter((exercice) => TIRES[exercice].accessoire === 'leviers');
const DERRIERE_LE_DOS: [Exercice, auMoins: number, auPlus: number][] = [
  ['rowingHautMachine', 9, 17],
  ['rowingMachine', 9, 17],
  ['rowingBasMachine', 9, 17],
  ['rowingYatesMachine', 9, 17],
  ['rowingTBarAllonge', 9, 17],
  ['rowingHalteres', 9, 17],
  ['rowingLargeMachine', 3, 9],
];

describe.each(STATUES)('$statue, tirages et rowings', ({ banc }) => {
  const { squelette } = banc;
  const { jalons } = squelette.contours!;
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const passages = new Map<Exercice, ReturnType<typeof passer>>();

  function passer(exercice: Exercice) {
    const releve: Releve = RELEVES_DES_TIRAGES[exercice];
    const images = banc.rejouer(MOUVEMENTS[exercice]);
    const brasTendus = images[0].posee.mains.G.prise;
    const phases = troisPhases(images, ({ posee }) => posee.mains.G.prise.distanceTo(brasTendus));
    return { releve, images, phases };
  }

  const jouer = (exercice: Exercice) => {
    if (!passages.has(exercice)) passages.set(exercice, passer(exercice));
    return passages.get(exercice)!;
  };

  const dansLeBuste = ({ posee }: Image, lieu: Vector3) => {
    const { position, rotation } = posee.os.get('thorax')!;
    return lieu.clone().sub(position).applyQuaternion(rotation.clone().invert());
  };
  const epaule = (image: Image) => dansLeBuste(image, os(image, 'brasHautG'));
  const poulieDe = (exercice: Exercice) =>
    AU_CABLE.includes(TIRES[exercice].accessoire)
      ? new Vector3(...MOUVEMENTS[exercice].ancre!)
      : undefined;
  const jour = ({ posee }: Image, exercice: Exercice) =>
    jourEntre(squelette, posee, TIRES[exercice].accessoire, DEVANT_DU_CORPS, poulieDe(exercice));
  // WHY: au triangle, les poings touchent parfois le corps avant la poignée : c'est l'un ou l'autre qui arrive.
  const niveauxDuContact = ({ posee }: Image, exercice: Exercice): number[] => {
    const { accessoire } = TIRES[exercice];
    const pieces = piecesTenues(accessoire, posee.mains, poulieDe(exercice)).map(jourAutourDe);
    return [pieces.slice(0, LES_DEUX_POINGS), pieces.slice(LES_DEUX_POINGS)].map((jours) => {
      let auPlusPres = { jour: Infinity, niveau: 0 };
      for (const bloc of DEVANT_DU_CORPS) {
        squelette.parcourirLaPeau(posee, bloc, (lieu, { y }) => {
          const ici = Math.min(...jours.map((jourDe) => jourDe(lieu)));
          if (ici < auPlusPres.jour) auPlusPres = { jour: ici, niveau: y };
        });
      }
      return auPlusPres.niveau;
    });
  };

  const versLeDos = (image: Image) => new Vector3(1, 0, 0).cross(axeDuBuste(image)).negate();
  const coudeDerriereLEpaule = (image: Image) =>
    os(image, 'avantHautG').clone().sub(os(image, 'brasHautG')).dot(versLeDos(image));

  const niveauDesMains = (image: Image) =>
    dansLeBuste(image, image.posee.mains.G.prise).add(squelette.pivot('thorax')).y;

  describe.each(EXERCICES)('%s', (exercice) => {
    it('suit les angles relevés dans les sources', () => {
      const { releve, phases } = jouer(exercice);
      for (const { ou, lu, ecart } of ecartsAuReleve(releve, phases)) {
        expect(ecart, `${ou} : ${lu.toFixed(1)}`).toBeLessThan(JEU_EN_DEGRES);
      }
    });

    it('ne balance ni le buste ni les jambes', () => {
      const { images } = jouer(exercice);
      for (const nom of ['bassin', 'cou', 'jambeG', 'jambeD', 'piedG', 'piedD']) {
        for (const axe of ['x', 'y', 'z'] as const) {
          expect(
            etendue(images.map((image) => os(image, nom)[axe])),
            `${nom}, ${axe}`,
          ).toBeLessThan(1.5 * CENTIMETRE);
        }
      }
    });

    it('tire d’abord les omoplates, puis les coudes', () => {
      const { images, phases } = jouer(exercice);
      const [depart, fin] = [epaule(phases.depart), epaule(phases.fin)];
      const course = depart.distanceTo(fin);
      const pli = ({ posee }: Image) => flexionDuCoude(posee, 'G');
      const [tendu, plie] = [pli(phases.depart), pli(phases.fin)];
      const tirant = images.slice(images.indexOf(phases.depart), images.indexOf(phases.fin));
      const auQuart = tirant.find((image) => (pli(image) - tendu) / (plie - tendu) > 0.25)!;
      expect(course).toBeGreaterThan(2 * CENTIMETRE);
      expect(epaule(auQuart).distanceTo(depart) / course).toBeGreaterThan(0.25);
    });

    it('garde les deux mains à la même hauteur et de part et d’autre du buste', () => {
      for (const { posee } of jouer(exercice).images) {
        const { G, D } = posee.mains;
        expect(G.prise.x + D.prise.x).toBeCloseTo(0, 3);
        expect(G.prise.y).toBeCloseTo(D.prise.y, 3);
        expect(G.prise.z).toBeCloseTo(D.prise.z, 3);
      }
    });

    it('ne fait jamais entrer la charge dans le corps', () => {
      for (const image of jouer(exercice).images.filter((_, rang) => !(rang % UNE_IMAGE_SUR))) {
        expect(jour(image, exercice)).toBeGreaterThan(-CENTIMETRE);
      }
    });

    it('tient la charge à la largeur relevée', () => {
      const { images, releve } = jouer(exercice);
      if (!releve.priseEnCarrures) return;
      const [auMoins, auPlus] = releve.priseEnCarrures;
      for (const { posee } of images) {
        expect(posee.mains.G.prise.x / carrure).toBeGreaterThan(auMoins - 0.02);
        expect(posee.mains.G.prise.x / carrure).toBeLessThan(auPlus + 0.02);
      }
    });
  });

  it.each(EN_HAUT)('%s abaisse et recule les épaules en tirant', (exercice) => {
    const { depart, fin } = jouer(exercice).phases;
    expect(epaule(fin).y).toBeLessThan(epaule(depart).y - 2 * CENTIMETRE);
    expect(epaule(fin).z).toBeLessThan(epaule(depart).z);
  });

  it.each(EN_RAMANT)(
    '%s étire les épaules vers la charge, puis les serre en arrière',
    (exercice) => {
      const { depart, fin } = jouer(exercice).phases;
      const auRepos = squelette.auRepos('epaule', 'G').z - squelette.pivot('thorax').z;
      expect(epaule(depart).z).toBeGreaterThan(auRepos + CENTIMETRE);
      expect(epaule(fin).z).toBeLessThan(auRepos - 2.5 * CENTIMETRE);
    },
  );

  it.each(quiFinit('contact', 'contreLesCotes'))('%s touche le corps à la fin', (exercice) => {
    const { fin } = jouer(exercice).phases;
    expect(jour(fin, exercice)).toBeLessThan(0.002);
  });

  it.each(quiFinit('contact'))('%s touche le corps au niveau relevé', (exercice) => {
    const { arrivee } = TIRES[exercice] as { arrivee: { endroit: Endroit } };
    const { fin } = jouer(exercice).phases;
    const vise = niveauDe(jalons, arrivee.endroit);
    const ecarts = niveauxDuContact(fin, exercice).map((niveau) => Math.abs(niveau - vise));
    expect(Math.min(...ecarts)).toBeLessThan(4 * CENTIMETRE);
  });

  it.each(quiFinit('coudeDerriere'))('%s amène les mains au niveau relevé', (exercice) => {
    const { arrivee } = TIRES[exercice] as { arrivee: { endroit: Endroit } };
    const { fin } = jouer(exercice).phases;
    expect(Math.abs(niveauDesMains(fin) - niveauDe(jalons, arrivee.endroit))).toBeLessThan(
      3 * CENTIMETRE,
    );
  });

  it.each(quiFinit('presDeLEpaule'))(
    '%s amène les mains de chaque côté des épaules',
    (exercice) => {
      const { fin } = jouer(exercice).phases;
      const { prise } = fin.posee.mains.G;
      expect(Math.abs(prise.y - os(fin, 'brasHautG').y)).toBeLessThan(2 * CENTIMETRE);
      expect(prise.x).toBeGreaterThan(os(fin, 'brasHautG').x);
    },
  );

  it.each(DERRIERE_LE_DOS)('%s passe les coudes derrière le dos', (exercice, auMoins, auPlus) => {
    const recul = coudeDerriereLEpaule(jouer(exercice).phases.fin);
    expect(recul).toBeGreaterThan(auMoins * CENTIMETRE);
    expect(recul).toBeLessThan(auPlus * CENTIMETRE);
  });

  it.each(AUX_LEVIERS.filter((exercice) => exercice !== 'rowingTBarAllonge'))(
    '%s garde le levier à sa longueur',
    (exercice) => {
      const { pivot } = harmoniserLeGeste(MOUVEMENTS[exercice], squelette);
      const [, y, z] = pivot!;
      const longueurs = jouer(exercice).images.map(({ posee }) =>
        Math.hypot(posee.mains.G.prise.y - y, posee.mains.G.prise.z - z),
      );
      expect(etendue(longueurs)).toBeLessThan(CENTIMETRE);
    },
  );
});
