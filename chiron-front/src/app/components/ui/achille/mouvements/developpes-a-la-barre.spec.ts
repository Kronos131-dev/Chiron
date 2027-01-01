/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { RAYON_DE_LA_BARRE } from '../contours';
import { decoder } from '../corps';
import { BancDeMesure, Image, etendue, flexionDuCoude } from '../mesures';
import type { Bloc } from '../peau-d-appui';
import { type Banc, planDe, toucher } from '../sellerie';
import { lieuDeLOs as os, milieuDeLaCharge as charge } from './lectures';
import { MOUVEMENTS } from '.';

const CENTIMETRE = 0.01;
const DANS_LA_PEAU = 0.005;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const UNE_IMAGE_SUR = 8;

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

type Exercice = keyof typeof MOUVEMENTS;

const A_LA_BARRE: Exercice[] = [
  'developpeCouche',
  'developpeCoucheLarge',
  'developpeCoucheSerre',
  'developpeInverse',
  'developpeCoucheGuide',
  'developpeCoucheSerreGuide',
  'developpeIncline',
  'developpeInclineRaide',
  'developpeDecline',
  'developpeDeclineLarge',
];
const SUR_RAILS: Exercice[] = ['developpeCoucheGuide', 'developpeCoucheSerreGuide'];
const MACHINES_A_DOSSIER_DROIT: Exercice[] = [
  'developpeIsoLateralLarge',
  'developpeMachineTresIncline',
];
const D_UN_BRAS_OU_DES_DEUX: [Exercice, Exercice][] = [
  ['developpeMachineUnBras', 'developpeMachine'],
  ['developpeAssisMachineUnBras', 'developpeAssisMachine'],
];

describe.each(STATUES)('$statue, développés à la barre', ({ banc }) => {
  const { squelette } = banc;
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const passages = new Map<Exercice, Image[]>();

  const jouer = (exercice: Exercice): Image[] => {
    if (!passages.has(exercice)) passages.set(exercice, banc.rejouer(MOUVEMENTS[exercice]));
    return passages.get(exercice)!;
  };
  const enBas = (exercice: Exercice): Image =>
    jouer(exercice).reduce((a, b) =>
      flexionDuCoude(b.posee, 'G') > flexionDuCoude(a.posee, 'G') ? b : a,
    );
  const jusquALaPeau = (image: Image, blocs: Bloc[]): number => {
    const barre = charge(image);
    let proche = Infinity;
    for (const bloc of blocs) {
      squelette.parcourirLaPeau(image.posee, bloc, ({ x, y, z }) => {
        if (Math.abs(x) < 0.2) proche = Math.min(proche, Math.hypot(y - barre.y, z - barre.z));
      });
    }
    return proche - RAYON_DE_LA_BARRE;
  };
  const coudesEcartes = (exercice: Exercice): number => {
    const image = enBas(exercice);
    const bras = os(image, 'avantHautG').clone().sub(os(image, 'brasHautG'));
    const tronc = os(image, 'bassin').clone().sub(os(image, 'cou'));
    return bras.angleTo(new Vector3(0, tronc.y, tronc.z));
  };
  const prise = (exercice: Exercice) => enBas(exercice).posee.mains.G.prise.x / carrure;

  describe.each(A_LA_BARRE)('%s', (exercice) => {
    it('touche la poitrine en bas, sans y entrer', () => {
      const jour = jusquALaPeau(enBas(exercice), ['poitrine']);
      expect(jour).toBeLessThan(0);
      expect(jour).toBeGreaterThan(-DANS_LA_PEAU);
    });

    it('finit bras tendus', () => {
      const flexions = jouer(exercice).map(({ posee }) => flexionDuCoude(posee, 'G'));
      expect(Math.min(...flexions)).toBeLessThan(8);
    });

    it('garde le haut du dos sur le banc', () => {
      const bancs = MOUVEMENTS[exercice].decor!.filter(({ type }) => type === 'banc') as Banc[];
      const dossier = planDe(bancs.at(-1)!);
      for (const { posee } of jouer(exercice).filter((_, rang) => rang % UNE_IMAGE_SUR === 0)) {
        const { ecart } = toucher(squelette, posee, dossier, 'haut')!;
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
      }
    });
  });

  it.each(SUR_RAILS)('monte droit sur les rails dans %s', (exercice) => {
    expect(etendue(jouer(exercice).map((image) => charge(image).z))).toBeLessThan(0.002);
  });

  it('rapproche les coudes du corps quand la prise se resserre', () => {
    expect(prise('developpeCoucheSerre')).toBeLessThan(prise('developpeCouche') - 0.2);
    expect(prise('developpeCouche')).toBeLessThan(prise('developpeCoucheLarge') - 0.2);
    expect(coudesEcartes('developpeCoucheSerre')).toBeLessThan(coudesEcartes('developpeCouche'));
    expect(coudesEcartes('developpeCouche')).toBeLessThan(coudesEcartes('developpeCoucheLarge'));
  });

  it.each(MACHINES_A_DOSSIER_DROIT)(
    'ne pousse pas la poitrine en avant pour poser la tête sur un dossier droit dans %s',
    (exercice) => {
      const { brute } = jouer(exercice)[0];
      expect(Math.abs(brute.poitrine ?? 0)).toBeLessThan(6);
    },
  );

  it.each(D_UN_BRAS_OU_DES_DEUX)('tient le buste dans %s comme dans %s', (unBras, lesDeux) => {
    const [seul, ensemble] = [unBras, lesDeux].map((exercice) => enBas(exercice));
    for (const axe of ['x', 'y', 'z'] as const) {
      expect(os(seul, 'cou')[axe]).toBeCloseTo(os(ensemble, 'cou')[axe], 1);
    }
    expect(Math.abs((seul.brute.poitrine ?? 0) - (ensemble.brute.poitrine ?? 0))).toBeLessThan(1);
    const ecart = flexionDuCoude(seul.posee, 'G') - flexionDuCoude(ensemble.posee, 'G');
    expect(Math.abs(ecart)).toBeLessThan(5);
  });
});
