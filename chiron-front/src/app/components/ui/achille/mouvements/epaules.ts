import { Decor, Geste } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  MAIN_LIBRE,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  bancIncline,
  couche,
  debout,
  enPlanche,
  entre,
  penche,
  surLeBuste,
} from './postures';
import {
  BANC_DECLINE,
  DESCENDRE,
  NEUTRE,
  decline,
  appuiePoulie,
  developper,
  elever,
  surParalleles,
} from './poussee';

const PAUMES_FACE_A_FACE: Triplet = [0, 0, -1];
const POUSSER = { enHaut: 0.35 };
const LEVER = { aller: 1.1, retour: 1.6 };

const AU_DESSUS = surLeBuste([0.25, 2.04, 0], [1, 0, 0.1]);
const A_L_EPAULE = surLeBuste([0.3, 1.46, 0.08], [0.6, -1, 0.2], PAUMES_FACE_A_FACE);
const NEUTRE_AU_DESSUS = surLeBuste([0.23, 2.04, 0], [1, 0, 0.1], PAUMES_FACE_A_FACE);
const BRAS_BAS: Bras = { bras: [0.2, -1, 0.05], avant: [0.05, -1, 0.2], prise: [0, 0, 1] };
const BRAS_EN_CROIX: Bras = { bras: [1, 0, 0.18], avant: [1, -0.05, 0.36], prise: [0, 0, 1] };

const arnold = (main: Triplet, coude: Triplet, prise: Triplet): Pose =>
  couche(8, surLeBuste(main, coude, prise));

const enGenoux = (epaule: number): Pose => {
  const pente = Math.asin((epaule - 0.05) / 0.944);
  const [haut, long] = [Math.sin(pente), Math.cos(pente)];
  return {
    bassin: [0, 0.06 + 0.414 * haut, -0.28 + 0.414 * long],
    penche: 90 - (pente * 180) / Math.PI,
    tete: -18,
    bras: { main: [0.32, 0.045, 0.48], coude: [0.75, 0.3, -1], paume: [0, 0, 1] },
    jambe: { cuisse: [0.03, -haut, -long], tibia: [0, 0.4, -1], genou: [0, -1, 0.2] },
  };
};

const enPoirier = (hanches: number): Pose => ({
  bassin: [0, hanches, 0],
  penche: 180,
  tete: -24,
  bras: { main: [0.28, 0.045, -0.06], coude: [0.8, 0.2, 0.6], paume: [0, 0, -1] },
  jambe: { cuisse: [0.03, 1, 0.05], tibia: [0, 1, 0.05], genou: [0, 0, -1] },
});

const rotation = (avant: Triplet): Pose =>
  debout({ bras: { bras: [0.1, -1, 0.02], avant, prise: NEUTRE }, brasDroit: MAIN_LIBRE });

const BLOCS: Decor[] = [-0.36, 0.36].map((x) => ({
  type: 'caisson',
  lieu: [x, 0.09, 0.46],
  taille: [0.24, 0.18, 0.34],
}));

export const EPAULES = {
  developpeArnold: {
    porte: 'mains',
    azimut: 34,
    decor: bancIncline(8),
    cles: [
      { duree: 0.7, pause: 0.25, pose: arnold([0.15, 1.42, 0.24], [0.5, -1, 0.7], [1, 0, 0]) },
      { duree: 0.6, pose: arnold([0.4, 1.56, 0.1], [1, -0.7, 0], PAUMES_FACE_A_FACE) },
      { duree: 0.7, pause: 0.35, pose: arnold([0.27, 2.03, 0], [1, 0, 0.1], [-1, 0, 0]) },
      { duree: 0.8, pose: arnold([0.4, 1.56, 0.1], [1, -0.7, 0], PAUMES_FACE_A_FACE) },
    ],
  },
  developpeNeutre: {
    porte: 'mains',
    azimut: 62,
    decor: [{ type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.98] }],
    cles: developper(88, 0.3, PAUMES_FACE_A_FACE),
  },
  developpeInclineNeutre: {
    porte: 'mains',
    azimut: 58,
    decor: bancIncline(50),
    cles: developper(50, 0.3, PAUMES_FACE_A_FACE),
  },
  developpeALaGorge: {
    porte: 'mains',
    azimut: 62,
    decor: [{ type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.98] }],
    cles: entre(
      couche(88, surLeBuste([0.44, 1.46, 0.54], [1, -0.2, 0])),
      couche(88, surLeBuste([0.44, 1.47, 0.16], [1, -0.1, -0.7])),
      DESCENDRE,
    ),
  },
  developpeMilitaireNeutre: {
    porte: 'mains',
    azimut: 35,
    cles: entre(debout({ bras: A_L_EPAULE }), debout({ bras: NEUTRE_AU_DESSUS }), POUSSER),
  },
  developpeUnBras: {
    porte: 'mains',
    azimut: 32,
    cles: entre(
      debout({ bras: A_L_EPAULE, brasDroit: MAIN_SUR_LA_HANCHE }),
      debout({ bras: AU_DESSUS, brasDroit: MAIN_SUR_LA_HANCHE }),
      POUSSER,
    ),
  },
  developpeAlterne: {
    porte: 'mains',
    azimut: 32,
    cles: entre(
      debout({ flanc: 6, bras: A_L_EPAULE, brasDroit: NEUTRE_AU_DESSUS }),
      debout({ flanc: -6, bras: NEUTRE_AU_DESSUS, brasDroit: A_L_EPAULE }),
      { aller: 1.3, retour: 1.3 },
    ),
  },
  developpeNuque: {
    porte: 'mains',
    azimut: 145,
    cles: entre(
      debout({ tete: 8, bras: surLeBuste([0.46, 1.55, -0.13], [0.4, -1, -0.2]) }),
      debout({ bras: surLeBuste([0.42, 1.95, -0.05], [1, 0, 0]) }),
      POUSSER,
    ),
  },
  elevationLateraleAssise: {
    porte: 'mains',
    azimut: 20,
    ancre: [-0.9, 0.12, 0.16],
    pivot: [0.24, 1.09, -0.32],
    decor: [TABOURET],
    cles: entre(assis({ bras: BRAS_BAS }), assis({ bras: BRAS_EN_CROIX }), LEVER),
  },
  elevationLateraleUnBras: {
    porte: 'mains',
    azimut: 20,
    ancre: [-0.75, 0.12, 0.12],
    ancreUnique: true,
    cles: entre(
      debout({ bras: BRAS_BAS, brasDroit: MAIN_LIBRE }),
      debout({ bras: BRAS_EN_CROIX, brasDroit: MAIN_LIBRE }),
      LEVER,
    ),
  },
  elevationFrontaleUnBras: {
    porte: 'mains',
    azimut: 62,
    ancre: [0.22, 0.12, -0.8],
    ancreUnique: true,
    cles: entre(
      debout({
        bras: { bras: [0.12, -1, 0.05], avant: [0, -1, 0.18], prise: [-1, 0, 0] },
        brasDroit: MAIN_LIBRE,
      }),
      debout({
        bras: { bras: [0.05, 0, 1], avant: [-0.02, 0.03, 1], prise: [-1, 0, 0] },
        brasDroit: MAIN_LIBRE,
      }),
      LEVER,
    ),
  },
  elevationFrontaleADeuxMains: {
    porte: 'jointes',
    azimut: 48,
    cles: elever(
      { bras: [-0.05, -1, 0.42], avant: [-0.2, -1, 0.62], prise: [0, 0.35, 1] },
      { bras: [-0.05, 0, 1], avant: [-0.2, 0.04, 1], prise: [0, 1, 0] },
    ),
  },
  elevationDiagonale: {
    porte: 'mains',
    azimut: 30,
    cles: elever(
      { bras: [0.2, -1, 0.1], avant: [0.05, -1, 0.2], prise: [0, 0, 1] },
      { bras: [0.75, 0.05, 0.7], avant: [0.7, 0.05, 0.75], prise: [0, 1, 0] },
    ),
  },
  oiseauAssis: {
    porte: 'mains',
    azimut: 30,
    decor: [{ type: 'banc', de: [0, 0.4, 0.14], a: [0, 0.4, -0.5] }],
    cles: ([0, 1] as const).map((leve) => ({
      duree: leve ? 1.1 : 1.6,
      pause: 0.3,
      pose: assis({
        penche: 68,
        tete: -20,
        jambe: { pied: [0.12, 0, 0.42], genou: [0.1, 1, 0.5] },
        bras: leve
          ? { bras: [1, 0.05, 0.1], avant: [1, -0.05, 0.3], prise: [0, 0, 1] }
          : { bras: [0.3, -1, 0.1], avant: [-0.1, -1, -0.25], prise: [0, 0, 1] },
      }),
    })),
  },
  oiseauTeteAppuyee: {
    porte: 'mains',
    azimut: 40,
    decor: [{ type: 'banc', de: [0, 0.5, 0.62], a: [0, 0.98, 0.76], largeur: 0.3 }],
    cles: entre(
      penche({
        penche: 74,
        tete: 0,
        bras: { bras: [0.05, -1, 0.05], avant: [-0.1, -1, 0.12], prise: [0, 0, 1] },
      }),
      penche({
        penche: 74,
        tete: 0,
        bras: { bras: [1, 0.05, 0.1], avant: [1, -0.05, 0.3], prise: [0, 0, 1] },
      }),
      POUSSER,
    ),
  },
  oiseauPoulie: {
    porte: 'jointes',
    azimut: 24,
    ancre: [-1.1, 1.62, 0.5],
    cles: elever(
      { bras: [-0.22, 0, 1], avant: [-0.35, 0.02, 1], prise: NEUTRE },
      { bras: [1, 0.02, 0.05], avant: [1, 0.02, 0.2], prise: NEUTRE },
    ),
  },
  oiseauMachine: {
    porte: 'mains',
    azimut: 140,
    pivot: [0.3, 1.95, 0.2],
    decor: [TABOURET, { type: 'banc', de: [0, 0.78, 0.2], a: [0, 1.2, 0.2], dossier: true }],
    cles: entre(
      assis({ bras: surLeBuste([0.12, 1.42, 0.54], [1, 0, 0], NEUTRE) }),
      assis({ bras: surLeBuste([0.73, 1.44, 0.06], [0.3, -0.3, -1], NEUTRE) }),
      POUSSER,
    ),
  },
  ecarteElastique: {
    porte: 'entre',
    azimut: 24,
    cles: elever(
      { bras: [0, 0, 1], avant: [0, 0.02, 1], prise: [-1, 0, 0] },
      { bras: [1, 0, 0.38], avant: [1, 0.02, 0.46], prise: [0, 0, 1] },
    ),
  },
  rotationExterne: {
    porte: 'mains',
    azimut: 26,
    ancre: [-0.95, 1.12, 0.25],
    ancreUnique: true,
    cles: entre(rotation([-0.72, 0, 0.7]), rotation([0.62, 0, 0.78]), LEVER),
  },
  rotationInterne: {
    porte: 'mains',
    azimut: 26,
    ancre: [1.1, 1.12, 0.25],
    ancreUnique: true,
    cles: entre(rotation([0.62, 0, 0.78]), rotation([-0.72, 0, 0.7]), LEVER),
  },
  developpeLandmine: {
    porte: 'jointes',
    azimut: 60,
    ancre: [0, 0.03, 1.7],
    cles: entre(
      debout({ penche: 8, bras: surLeBuste([0.05, 1.34, 0.22], [0.7, -1, 0], NEUTRE) }),
      debout({ penche: 14, bras: surLeBuste([0.05, 1.68, 0.44], [1, -0.4, 0], NEUTRE) }),
      POUSSER,
    ),
  },
  developpeLandmineUnBras: {
    porte: 'mains',
    azimut: 60,
    ancre: [0.1, 0.03, 1.7],
    cles: entre(
      debout({
        penche: 8,
        bras: surLeBuste([0.22, 1.4, 0.18], [0.5, -1, 0], [0, 0.6, -1]),
        brasDroit: MAIN_SUR_LA_HANCHE,
      }),
      debout({
        penche: 14,
        bras: surLeBuste([0.16, 1.76, 0.4], [1, -0.4, 0], [0, 0.6, -1]),
        brasDroit: MAIN_SUR_LA_HANCHE,
      }),
      POUSSER,
    ),
  },
  ecarteDecline: {
    porte: 'mains',
    azimut: 40,
    decor: BANC_DECLINE,
    cles: entre(
      decline(surLeBuste([0.1, 1.38, 0.53], [1, 0, -0.1], [0, 0.4, -1])),
      decline(surLeBuste([0.76, 1.36, 0.06], [0.5, -0.3, -1], [0, 0.4, -1])),
      DESCENDRE,
    ),
  },
  developpePoulieAssis: {
    porte: 'jointes',
    azimut: 50,
    ancre: [0.75, 1.25, -0.85],
    decor: bancIncline(8),
    cles: entre(
      couche(8, surLeBuste([0.42, 1.28, 0.1], [1, -0.2, -0.7])),
      couche(8, surLeBuste([0.16, 1.34, 0.53], [1, -0.4, 0])),
      { enHaut: 0.3 },
    ),
  },
  developpeAssisAuSol: {
    porte: 'mains',
    azimut: 40,
    cles: ([A_L_EPAULE, AU_DESSUS] as const).map((bras, rang) => ({
      duree: rang ? 1.1 : 1.6,
      pause: 0.35,
      pose: {
        bassin: [0, 0.14, 0] as Triplet,
        penche: 4,
        bras,
        brasDroit: { main: [0.42, 0.045, 0.06], coude: [1, 0.2, -0.5], paume: [0.6, 0, 0.8] },
        jambe: { cuisse: [0.42, 0.02, 1], tibia: [0.4, -0.06, 1] },
      },
    })),
  },
  ecartePoulieBasse: {
    porte: 'jointes',
    azimut: 24,
    ancre: [1.05, 0.14, -0.25],
    cles: entre(
      appuiePoulie(surLeBuste([0.46, 0.98, 0.02], [0.5, 0.2, -1], [0, 0.4, 1])),
      appuiePoulie(surLeBuste([0.07, 1.48, 0.5], [1, -0.4, 0], [0.6, 1, 0])),
      { enHaut: 0.4 },
    ),
  },
  pompeLarge: {
    azimut: 58,
    cles: entre(enPlanche(0.54, { ecart: 0.47 }), enPlanche(0.26, { ecart: 0.47 }), DESCENDRE),
  },
  pompeGenoux: { azimut: 58, cles: entre(enGenoux(0.58), enGenoux(0.27), DESCENDRE) },
  pompeProfonde: {
    azimut: 58,
    decor: BLOCS,
    cles: entre(
      enPlanche(0.76, { mains: 0.18, ecart: 0.36 }),
      enPlanche(0.34, { mains: 0.18, ecart: 0.36 }),
      DESCENDRE,
    ),
  },
  pompePoirier: {
    azimut: 150,
    decor: [{ type: 'caisson', lieu: [0, 1.15, 0.24], taille: [1.2, 2.3, 0.08] }],
    cles: entre(enPoirier(1.1), enPoirier(0.88), DESCENDRE),
  },
  appuiTendu: {
    azimut: 55,
    decor: [{ type: 'paralleles', hauteur: 1.18, z: 0, ecart: 0.6 }],
    cles: [{ duree: 1, pose: surParalleles(1.2, 4) }],
  },
  dipsAnneaux: {
    porte: 'jointes',
    azimut: 50,
    ancre: [0.31, 2.6, 0.02],
    cles: entre(surParalleles(1.2, 10), surParalleles(0.93, 26), DESCENDRE),
  },
} satisfies Record<string, Geste>;
