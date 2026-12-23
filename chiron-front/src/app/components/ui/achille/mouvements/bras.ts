import { Geste } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  FENDU,
  MAIN_LIBRE,
  assis,
  bancIncline,
  bancVentral,
  couche,
  debout,
  entre,
} from './postures';
import { BANC_DECLINE, DESCENDRE, decline, elever } from './poussee';

const SUPINATION: Triplet = [1, 0, 0];
const PRONATION: Triplet = [-1, 0, 0];
const COUDE_AU_CORPS: Triplet = [0.16, -1, 0];
const FLEXION = { aller: 1.1, retour: 1.7 };

const avantBras = (avant: Triplet, prise: Triplet, bras = COUDE_AU_CORPS): Bras => ({
  bras,
  avant,
  prise,
});
const BAS = avantBras([0.06, -1, 0.2], SUPINATION);
const HAUT = avantBras([0.05, 0.8, 0.62], SUPINATION, [0.16, -1, 0.15]);
const OUVERT_BAS = avantBras([0.5, -1, 0.16], [0.6, 0, -1], [0.2, -1, -0.02]);
const OUVERT_HAUT = avantBras([0.72, 0.62, 0.34], [0.5, 0, -1], [0.2, -1, 0.06]);
const MARTEAU_BAS = avantBras([0.05, -1, 0.2], [0, 0, 1]);
const MARTEAU_HAUT = avantBras([0, 0.8, 0.62], [0, 1, -0.4], [0.16, -1, 0.14]);
const MARTEAU_CROISE = avantBras([-0.85, 0.6, 0.5], [0.2, 1, -0.4], [0.1, -1, 0.2]);

const VENTRAL: Triplet = [0, 0.8, -0.2];
const surLeVentre = (bras: Bras): Pose => ({
  bassin: VENTRAL,
  penche: 48,
  tete: -14,
  bras,
  jambe: { pied: [0.18, 0, -0.56], talon: 40, genou: [0.1, 0, 1] },
});

const NUQUE_BAS: Bras = { bras: [0.2, 1, 0.16], avant: [-0.5, -0.7, -0.62], prise: [0, 0, -1] };
const NUQUE_HAUT: Bras = { bras: [0.12, 1, 0.05], avant: [-0.5, 1, 0], prise: [0, 0, -1] };

const assisCoudeSurCuisse = (avant: Triplet): Pose =>
  assis({
    penche: 40,
    dos: 10,
    tete: -6,
    torsion: 8,
    bras: avantBras(avant, SUPINATION, [0.02, -1, 0.22]),
    brasDroit: { main: [0.29, 0.64, 0.29], coude: [1, 0.3, 0], paume: [-0.2, -0.45, 0.9] },
    jambe: { pied: [0.36, 0, 0.32], ouverture: 30, genou: [0.9, 0.6, 0.6] },
  });

export const BRAS = {
  curlAssis: {
    porte: 'mains',
    azimut: 40,
    decor: bancIncline(8),
    cles: entre(couche(8, BAS), couche(8, HAUT), FLEXION),
  },
  curlInterieurAssis: {
    porte: 'mains',
    azimut: 25,
    decor: bancIncline(8),
    cles: entre(couche(8, OUVERT_BAS), couche(8, OUVERT_HAUT), FLEXION),
  },
  curlInterieur: {
    porte: 'mains',
    azimut: 25,
    cles: elever(OUVERT_BAS, OUVERT_HAUT),
  },
  curlConcentration: {
    porte: 'mains',
    azimut: 30,
    decor: [{ type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.5] }],
    cles: entre(
      assisCoudeSurCuisse([-0.05, -1, 0.12]),
      assisCoudeSurCuisse([-0.12, 0.62, 0.72]),
      FLEXION,
    ),
  },
  curlZottman: {
    porte: 'mains',
    azimut: 38,
    cles: [
      { duree: 0.3, pause: 0.1, pose: debout({ bras: BAS }) },
      { duree: 1.1, pause: 0.1, pose: debout({ bras: HAUT }) },
      { duree: 0.3, pose: debout({ bras: { ...HAUT, prise: [0, 1, -0.4] } }) },
      { duree: 0.3, pose: debout({ bras: { ...HAUT, prise: PRONATION } }) },
      { duree: 1.6, pause: 0.1, pose: debout({ bras: { ...BAS, prise: PRONATION } }) },
      { duree: 0.3, pose: debout({ bras: { ...BAS, prise: [0, 0, 1] } }) },
    ],
  },
  curlUnBras: {
    porte: 'mains',
    azimut: 38,
    ancre: [0.24, 0.12, 0.62],
    ancreUnique: true,
    cles: entre(
      debout({ bras: BAS, brasDroit: MAIN_LIBRE }),
      debout({ bras: HAUT, brasDroit: MAIN_LIBRE }),
      FLEXION,
    ),
  },
  curlMarteauUnBras: {
    porte: 'mains',
    azimut: 38,
    cles: entre(
      debout({ bras: MARTEAU_BAS, brasDroit: MAIN_LIBRE }),
      debout({ bras: MARTEAU_HAUT, brasDroit: MAIN_LIBRE }),
      FLEXION,
    ),
  },
  curlMarteauCroise: {
    porte: 'mains',
    azimut: 28,
    cles: [
      { duree: 1.2, pause: 0.15, pose: debout({ bras: MARTEAU_BAS, brasDroit: MARTEAU_BAS }) },
      { duree: 1, pause: 0.2, pose: debout({ bras: MARTEAU_CROISE, brasDroit: MARTEAU_BAS }) },
      { duree: 1.2, pause: 0.15, pose: debout({ bras: MARTEAU_BAS, brasDroit: MARTEAU_BAS }) },
      { duree: 1, pause: 0.2, pose: debout({ bras: MARTEAU_BAS, brasDroit: MARTEAU_CROISE }) },
    ],
  },
  curlPouliesHautes: {
    porte: 'jointes',
    azimut: 18,
    ancre: [1.25, 1.75, 0],
    cles: elever(
      { bras: [1, 0.04, 0.06], avant: [1, 0.1, 0.12], prise: [0, 0.1, -1] },
      { bras: [1, 0.06, 0.06], avant: [-0.62, 0.75, 0.12], prise: [0, 0.1, -1] },
    ),
  },
  curlBayesien: {
    porte: 'mains',
    azimut: 66,
    ancre: [0.24, 0.12, -0.95],
    ancreUnique: true,
    cles: entre(
      debout({
        ...FENDU,
        bassin: [0, 0.89, -0.05],
        bras: avantBras([0.05, -1, -0.32], SUPINATION, [0.12, -1, -0.42]),
        brasDroit: MAIN_LIBRE,
      }),
      debout({
        ...FENDU,
        bassin: [0, 0.89, -0.05],
        bras: avantBras([0.05, 0.62, 0.75], SUPINATION, [0.12, -1, -0.3]),
        brasDroit: MAIN_LIBRE,
      }),
      FLEXION,
    ),
  },
  curlTraine: {
    porte: 'mains',
    azimut: 60,
    cles: elever(
      avantBras([0.05, -1, 0.24], SUPINATION),
      avantBras([0.02, 0.08, 1], SUPINATION, [0.3, -0.72, -0.72]),
    ),
  },
  curlAraignee: {
    porte: 'mains',
    azimut: 60,
    decor: [bancVentral(VENTRAL, 48)],
    cles: entre(
      surLeVentre(avantBras([0, -1, 0.08], SUPINATION, [0.02, -1, 0.1])),
      surLeVentre(avantBras([0, 0.62, 0.76], SUPINATION, [0.02, -1, 0.14])),
      FLEXION,
    ),
  },
  curlInclineVentral: {
    porte: 'mains',
    azimut: 60,
    decor: [bancVentral(VENTRAL, 48)],
    cles: entre(
      surLeVentre(avantBras([0, -1, 0.08], [0, 0, 1], [0.02, -1, 0.1])),
      surLeVentre(avantBras([0, 0.62, 0.76], [0, 1, -0.6], [0.02, -1, 0.14])),
      FLEXION,
    ),
  },
  extensionNuqueCorde: {
    porte: 'jointes',
    azimut: 66,
    ancre: [0, 0.14, -0.95],
    cles: entre(
      debout({
        ...FENDU,
        penche: 14,
        bassin: [0, 0.89, 0],
        bras: { bras: [0.12, 1, 0.42], avant: [-0.16, -0.55, -0.85], prise: [0, 0.4, -1] },
      }),
      debout({
        ...FENDU,
        penche: 14,
        bassin: [0, 0.89, 0],
        bras: { bras: [0.1, 1, 0.42], avant: [-0.06, 1, 0.42], prise: [0, 0.4, -1] },
      }),
      { enHaut: 0.35 },
    ),
  },
  extensionNuqueAssise: {
    porte: 'jointes',
    azimut: 58,
    decor: bancIncline(6),
    cles: entre(couche(6, NUQUE_BAS), couche(6, NUQUE_HAUT), { aller: 1.1, retour: 1.6 }),
  },
  extensionNuqueUnBras: {
    porte: 'mains',
    azimut: 52,
    cles: entre(
      debout({
        bras: { bras: [0.15, 1, 0.12], avant: [-0.45, -0.7, -0.6], prise: [0, 0.3, -1] },
        brasDroit: MAIN_LIBRE,
      }),
      debout({
        bras: { bras: [0.1, 1, 0.05], avant: [-0.05, 1, 0], prise: [0, 0, -1] },
        brasDroit: MAIN_LIBRE,
      }),
      { aller: 1.1, retour: 1.6 },
    ),
  },
  barreAuFrontDecline: {
    porte: 'mains',
    azimut: 62,
    decor: BANC_DECLINE,
    cles: entre(
      decline({ bras: [0, 1, -0.12], avant: [-0.1, 1, -0.08] }),
      decline({ bras: [0, 1, -0.2], avant: [-0.1, -0.2, -1] }),
      DESCENDRE,
    ),
  },
  barreAuFrontIncline: {
    porte: 'mains',
    azimut: 62,
    ancre: [0, 0.2, -1.4],
    decor: bancIncline(50),
    cles: entre(
      couche(50, { bras: [0, 1, 0.12], avant: [-0.1, 1, 0.1] }),
      couche(50, { bras: [0, 1, 0.05], avant: [-0.1, -0.25, -1] }),
      DESCENDRE,
    ),
  },
  haltereAuFront: {
    porte: 'mains',
    azimut: 62,
    decor: [{ type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.98] }],
    cles: entre(
      couche(88, { bras: [0.02, 1, -0.15], avant: [-0.02, 1, -0.1], prise: [0, 0, -1] }),
      couche(88, { bras: [0.02, 1, -0.22], avant: [-0.02, -0.25, -1], prise: [0, -1, 0.2] }),
      DESCENDRE,
    ),
  },
  extensionPoulieUnBras: {
    porte: 'mains',
    azimut: 52,
    ancre: [0.18, 2.1, 0.5],
    ancreUnique: true,
    cles: entre(
      debout({
        penche: 10,
        bassin: [0, 0.89, -0.05],
        bras: { bras: [0.08, -1, 0.05], avant: [-0.05, 0.45, 0.9], prise: [0, 1, -0.4] },
        brasDroit: MAIN_LIBRE,
      }),
      debout({
        penche: 10,
        bassin: [0, 0.89, -0.05],
        bras: { bras: [0.08, -1, 0.02], avant: [0, -1, 0.16], prise: [0, 0.1, 1] },
        brasDroit: MAIN_LIBRE,
      }),
      { enHaut: 0.4 },
    ),
  },
  extensionPoulieInversee: {
    porte: 'mains',
    azimut: 52,
    ancre: [0, 2.1, 0.5],
    cles: entre(
      debout({
        penche: 10,
        bassin: [0, 0.89, -0.05],
        bras: { bras: [0.05, -1, 0.05], avant: [-0.05, 0.4, 0.92], prise: SUPINATION },
      }),
      debout({
        penche: 10,
        bassin: [0, 0.89, -0.05],
        bras: { bras: [0.05, -1, 0.12], avant: [-0.02, -1, 0.34], prise: SUPINATION },
      }),
      { enHaut: 0.4 },
    ),
  },
} satisfies Record<string, Geste>;
