import { Decor, Geste } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  BANC_PLAT,
  TABOURET,
  allonge,
  assis,
  bancIncline,
  couche,
  debout,
  enPlanche,
  entre,
  penche,
  surLeBuste,
} from './postures';

export const NEUTRE: Triplet = [0, 1, 0];
export const DESCENDRE = { aller: 1.7, retour: 1.1, enBas: 0.3, enHaut: 0.15 };
export const BRAS_VERS_LE_HAUT = (ecart: number, prise?: Triplet) =>
  surLeBuste([ecart, 1.43, 0.55], [1, -0.4, 0], prise);
const SUR_LA_POITRINE = (ecart: number, prise?: Triplet) =>
  surLeBuste([ecart, 1.31, 0.17], [1, -0.75, -0.7], prise);

export function developper(inclinaison: number, ecart: number, prise?: Triplet): Geste['cles'] {
  return entre(
    couche(inclinaison, BRAS_VERS_LE_HAUT(ecart, prise)),
    couche(inclinaison, SUR_LA_POITRINE(ecart, prise)),
    DESCENDRE,
  );
}

export function ecarter(inclinaison: number): Geste['cles'] {
  return entre(
    couche(inclinaison, surLeBuste([0.1, 1.4, 0.53], [1, 0, -0.1], [0, 0.4, -1])),
    couche(inclinaison, surLeBuste([0.76, 1.38, 0.06], [0.5, -0.3, -1], [0, 0.4, -1])),
    DESCENDRE,
  );
}

export const BANC_DECLINE: Decor[] = [
  { type: 'banc', de: [0, 0.47, 0.18], a: [0, 0.2, -0.86], largeur: 0.3 },
];
export const decline = (bras: Bras): Pose => ({
  bassin: [0, 0.62, 0],
  penche: -104,
  tete: 10,
  bras,
  jambe: { cuisse: [0.18, 0.3, 1], tibia: [0, -1, 0.1] },
});

export const surParalleles = (hauteur: number, buste: number): Pose => ({
  bassin: [0, hauteur, -0.06],
  penche: buste,
  tete: -buste / 2,
  bras: { main: [0.3, 1.18, 0.02], coude: [0.35, 0.3, -1], prise: [0, 0, 1] },
  jambe: { cuisse: [0.06, -1, 0.16], tibia: [0.02, -0.6, -0.8] },
});

const surLeBord = (hauteur: number): Pose => ({
  bassin: [0, hauteur, 0.22],
  penche: -4,
  bras: { main: [0.27, 0.48, 0], coude: [0.2, 0.3, -1], paume: [0, -0.25, 1] },
  jambe: { pied: [0.13, 0, 0.88], talon: -22, genou: [0.05, 1, 0] },
});

const enPique = (enBas: boolean): Pose => ({
  bassin: enBas ? [0, 0.74, 0.02] : [0, 0.86, -0.1],
  penche: enBas ? 150 : 138,
  tete: enBas ? -26 : -10,
  bras: { main: [0.3, 0.045, 0.42], coude: [0.8, 0.2, -1], paume: [0, 0, 1] },
  jambe: { pied: [0.12, 0, -0.6], talon: 52, genou: [0.1, 0, 1] },
});

export const appuiePoulie = (bras: Bras): Pose =>
  debout({
    penche: 12,
    bassin: [0, 0.88, -0.05],
    bras,
    jambe: { pied: [0.12, 0, 0.16], genou: [0.1, 0, 1] },
    jambeDroite: { pied: [0.12, 0, -0.3], talon: 16, genou: [0.1, 0, 1] },
  });

export const elever = (depart: Bras, arrivee: Bras): Geste['cles'] =>
  entre(debout({ bras: depart }), debout({ bras: arrivee }), { aller: 1.1, retour: 1.6 });

export const POUSSEE = {
  developpeCouche: {
    porte: 'mains',
    azimut: 62,
    decor: [BANC_PLAT],
    cles: developper(88, 0.41),
  },
  developpeCoucheSerre: {
    porte: 'mains',
    azimut: 62,
    decor: [BANC_PLAT],
    cles: entre(
      couche(88, BRAS_VERS_LE_HAUT(0.22)),
      couche(88, surLeBuste([0.22, 1.25, 0.17], [0.35, -1, -0.6])),
      DESCENDRE,
    ),
  },
  developpeIncline: {
    porte: 'mains',
    azimut: 58,
    pivot: [0.56, 1.95, 0.05],
    ancre: [1.05, 0.2, -0.35],
    decor: bancIncline(50),
    cles: developper(50, 0.41),
  },
  developpeDecline: {
    porte: 'mains',
    azimut: 62,
    pivot: [0.56, 1.75, 0.2],
    decor: BANC_DECLINE,
    cles: entre(
      decline(BRAS_VERS_LE_HAUT(0.41)),
      decline(surLeBuste([0.41, 1.24, 0.17], [1, -0.8, -0.6])),
      DESCENDRE,
    ),
  },
  developpeAuSol: {
    porte: 'mains',
    azimut: 62,
    cles: entre(
      allonge({ bras: BRAS_VERS_LE_HAUT(0.36) }),
      allonge({ bras: surLeBuste([0.42, 1.28, 0.22], [1, -0.8, -0.7]) }),
      DESCENDRE,
    ),
  },
  developpeMachine: {
    porte: 'mains',
    pivot: [0.56, 2.02, 0.1],
    azimut: 58,
    decor: bancIncline(10),
    cles: entre(couche(10, SUR_LA_POITRINE(0.38)), couche(10, BRAS_VERS_LE_HAUT(0.34)), {
      enHaut: 0.3,
    }),
  },
  developpePoulie: {
    porte: 'jointes',
    azimut: 50,
    ancre: [0.75, 1.25, -0.85],
    cles: entre(
      appuiePoulie(surLeBuste([0.42, 1.28, 0.1], [1, -0.2, -0.7])),
      appuiePoulie(surLeBuste([0.16, 1.36, 0.53], [1, -0.4, 0])),
      { enHaut: 0.3 },
    ),
  },
  pompe: { azimut: 58, cles: entre(enPlanche(0.6), enPlanche(0.27), DESCENDRE) },
  pompeSerree: {
    azimut: 58,
    cles: entre(enPlanche(0.6, { ecart: 0.16 }), enPlanche(0.29, { ecart: 0.16 }), DESCENDRE),
  },
  pompeInclinee: {
    azimut: 58,
    decor: [{ type: 'banc', de: [-0.55, 0.39, 0.5], a: [0.55, 0.39, 0.5] }],
    cles: entre(enPlanche(1, { mains: 0.43 }), enPlanche(0.69, { mains: 0.43 }), DESCENDRE),
  },
  pompeDeclinee: {
    azimut: 58,
    decor: [{ type: 'banc', de: [-0.42, 0.39, -0.8], a: [0.42, 0.39, -0.8] }],
    cles: entre(enPlanche(0.58, { pieds: 0.43 }), enPlanche(0.27, { pieds: 0.43 }), DESCENDRE),
  },
  pompePique: { azimut: 62, cles: entre(enPique(false), enPique(true), DESCENDRE) },
  ecarteCouche: {
    porte: 'mains',
    azimut: 40,
    ancre: [1.15, 0.2, -0.4],
    decor: [BANC_PLAT],
    cles: ecarter(88),
  },
  ecarteIncline: {
    porte: 'mains',
    azimut: 40,
    ancre: [1.15, 0.15, -0.3],
    decor: bancIncline(50),
    cles: ecarter(50),
  },
  ecartePoulie: {
    porte: 'jointes',
    azimut: 24,
    ancre: [1.05, 1.95, -0.2],
    cles: entre(
      appuiePoulie(surLeBuste([0.72, 1.5, 0.12], [0.3, 0.2, -1])),
      appuiePoulie(surLeBuste([0.07, 1.12, 0.46], [1, 0.3, 0])),
      { enHaut: 0.4 },
    ),
  },
  ecarteMachine: {
    porte: 'mains',
    pivot: [0.36, 2.05, -0.1],
    azimut: 32,
    decor: bancIncline(6),
    cles: entre(
      couche(6, surLeBuste([0.7, 1.36, 0.12], [0.3, -0.4, -1], NEUTRE)),
      couche(6, surLeBuste([0.09, 1.36, 0.52], [1, 0, 0], NEUTRE)),
      { enHaut: 0.4 },
    ),
  },
  dips: {
    azimut: 55,
    decor: [{ type: 'paralleles', hauteur: 1.18, z: 0, ecart: 0.6 }],
    cles: entre(surParalleles(1.2, 10), surParalleles(0.93, 26), DESCENDRE),
  },
  dipsBanc: {
    azimut: 60,
    decor: [{ type: 'banc', de: [-0.5, 0.4, -0.06], a: [0.5, 0.4, -0.06] }],
    cles: entre(surLeBord(0.53), surLeBord(0.27), DESCENDRE),
  },
  pullover: {
    porte: 'jointes',
    azimut: 66,
    decor: [BANC_PLAT],
    cles: entre(
      couche(88, surLeBuste([0.05, 1.44, 0.53], [1, 0, 0], [0, 1, 0])),
      couche(88, surLeBuste([0.05, 1.93, 0.1], [1, 0, 0.4], [0, 0, 1])),
      DESCENDRE,
    ),
  },
  developpeMilitaire: {
    porte: 'mains',
    sousLesPieds: true,
    ancre: [0.75, 0.12, -0.25],
    azimut: 35,
    cles: entre(
      debout({ bras: surLeBuste([0.38, 1.44, 0.14], [0.5, -1, 0.1]) }),
      debout({ bras: surLeBuste([0.38, 1.98, -0.02], [1, 0, 0.1]) }),
      { enHaut: 0.35 },
    ),
  },
  developpeAssis: {
    porte: 'mains',
    pivot: [0.52, 1.25, -0.75],
    ancre: [0.75, 0.12, -0.3],
    azimut: 38,
    decor: bancIncline(8),
    cles: entre(
      couche(8, surLeBuste([0.46, 1.46, 0.06], [0.7, -1, 0])),
      couche(8, surLeBuste([0.3, 1.98, 0], [1, 0, 0.1])),
      { enHaut: 0.35 },
    ),
  },
  pousseeDeJambes: {
    porte: 'mains',
    azimut: 38,
    cles: [
      {
        duree: 1.2,
        pause: 0.3,
        pose: debout({ bras: surLeBuste([0.3, 1.44, 0.14], [0.5, -0.9, 0.5]) }),
      },
      {
        duree: 0.5,
        pose: debout({
          bassin: [0, 0.77, -0.04],
          bras: surLeBuste([0.3, 1.44, 0.14], [0.5, -0.9, 0.5]),
        }),
      },
      {
        duree: 0.45,
        pause: 0.45,
        pose: debout({ bras: surLeBuste([0.36, 1.98, -0.02], [1, 0, 0.1]) }),
      },
    ],
  },
  elevationLaterale: {
    porte: 'mains',
    ancre: [0.13, 0.03, 0],
    azimut: 20,
    cles: elever(
      { bras: [0.2, -1, 0.05], avant: [0.05, -1, 0.2], prise: [0, 0, 1] },
      { bras: [1, 0, 0.18], avant: [1, -0.05, 0.36], prise: [0, 0, 1] },
    ),
  },
  elevationFrontale: {
    porte: 'mains',
    ancre: [0, 0.12, -0.75],
    azimut: 48,
    cles: elever(
      { bras: [0.12, -1, 0.08], avant: [0, -1, 0.2], prise: [-1, 0, 0] },
      { bras: [0.05, 0, 1], avant: [-0.05, 0.03, 1], prise: [-1, 0, 0] },
    ),
  },
  oiseau: {
    porte: 'mains',
    azimut: 28,
    cles: entre(
      penche({ bras: { bras: [0.05, -1, 0.05], avant: [-0.1, -1, 0.12], prise: [0, 0, 1] } }),
      penche({ bras: { bras: [1, 0.05, 0.1], avant: [1, -0.05, 0.3], prise: [0, 0, 1] } }),
      { enHaut: 0.35 },
    ),
  },
  tirageMenton: {
    porte: 'mains',
    sousLesPieds: true,
    ancre: [0, 0.1, 0.36],
    azimut: 30,
    cles: elever(
      { main: [0.2, 0.82, 0.13], coude: [1, 0, -0.2] },
      { main: [0.2, 1.3, 0.16], coude: [1, 0.7, 0] },
    ),
  },
  tirageVisage: {
    porte: 'jointes',
    azimut: 50,
    ancre: [0, 1.7, 1.25],
    cles: entre(
      debout({ bras: { main: [0.07, 1.55, 0.52], coude: [1, -0.2, 0], prise: [0, 1, 0] } }),
      debout({
        penche: -4,
        bras: { main: [0.27, 1.6, 0.16], coude: [1, 0.05, -0.4], prise: [0, 1, 0] },
      }),
      { enHaut: 0.45 },
    ),
  },
  curl: {
    porte: 'mains',
    azimut: 38,
    cles: elever(
      { bras: [0.16, -1, 0], avant: [0.08, -1, 0.2], prise: [1, 0, 0] },
      { bras: [0.16, -1, 0.16], avant: [0.05, 0.8, 0.62], prise: [1, 0, 0] },
    ),
  },
  curlMarteau: {
    porte: 'mains',
    ancre: [0, 0.12, 0.62],
    azimut: 38,
    cles: elever(
      { bras: [0.16, -1, 0], avant: [0.05, -1, 0.2], prise: [0, 0, 1] },
      { bras: [0.16, -1, 0.14], avant: [0, 0.8, 0.62], prise: [0, 1, -0.4] },
    ),
  },
  curlInverse: {
    porte: 'mains',
    ancre: [0, 0.12, 0.62],
    azimut: 38,
    cles: elever(
      { bras: [0.16, -1, 0], avant: [0.05, -1, 0.2], prise: [-1, 0, 0] },
      { bras: [0.16, -1, 0.14], avant: [0, 0.75, 0.66], prise: [-1, 0, 0] },
    ),
  },
  curlPoulie: {
    porte: 'mains',
    azimut: 50,
    ancre: [0, 0.12, 0.62],
    cles: elever(
      { bras: [0.12, -1, 0], avant: [0.02, -1, 0.35], prise: [1, 0, 0] },
      { bras: [0.12, -1, 0.14], avant: [0, 0.75, 0.66], prise: [1, 0, 0] },
    ),
  },
  curlIncline: {
    porte: 'mains',
    azimut: 45,
    decor: bancIncline(40),
    cles: entre(
      couche(40, { bras: [0.2, -1, -0.05], avant: [0.08, -1, 0.1], prise: [1, 0, 0] }),
      couche(40, { bras: [0.2, -1, 0.05], avant: [0.05, 0.75, 0.66], prise: [1, 0, 0] }),
      { aller: 1.1, retour: 1.7 },
    ),
  },
  curlPupitre: {
    porte: 'mains',
    ancre: [0, 0.15, 1.2],
    pivot: [0.37, 0.82, 0.36],
    azimut: 55,
    decor: [TABOURET, { type: 'banc', de: [0, 1.0, 0.18], a: [0, 0.74, 0.5], largeur: 0.56 }],
    cles: ([0, 1] as const).map((plie) => ({
      duree: plie ? 1.1 : 1.7,
      pause: 0.25,
      pose: assis({
        penche: 12,
        tete: 8,
        bras: {
          bras: [-0.1, -0.72, 0.8],
          avant: plie ? [0, 0.95, 0.1] : [0, -0.5, 1],
          prise: [1, 0, 0],
        },
        jambe: { pied: [0.32, 0, 0.3], ouverture: 20, genou: [0.7, 0.6, 0.6] },
      }),
    })),
  },
  extensionPoulie: {
    porte: 'mains',
    azimut: 52,
    ancre: [0, 2.1, 0.5],
    cles: entre(
      debout({
        penche: 12,
        bassin: [0, 0.885, -0.05],
        bras: { bras: [0.05, -1, 0.05], avant: [-0.15, 0.45, 0.9] },
      }),
      debout({
        penche: 12,
        bassin: [0, 0.885, -0.05],
        bras: { bras: [0.05, -1, 0.02], avant: [-0.05, -1, 0.2] },
      }),
      { enHaut: 0.4 },
    ),
  },
  extensionNuque: {
    porte: 'jointes',
    azimut: 60,
    cles: elever(
      { bras: [0.2, 1, 0.16], avant: [-0.5, -0.7, -0.62], prise: [0, 0, -1] },
      { bras: [0.12, 1, 0.05], avant: [-0.5, 1, 0], prise: [0, 0, -1] },
    ),
  },
  extensionNuqueBarre: {
    porte: 'mains',
    azimut: 60,
    cles: elever(
      { bras: [0.1, 1, 0.16], avant: [-0.2, -0.65, -0.75] },
      { bras: [0.05, 1, 0.05], avant: [-0.05, 1, -0.05] },
    ),
  },
  barreAuFront: {
    porte: 'mains',
    ancre: [0, 0.5, -1.75],
    azimut: 62,
    decor: [BANC_PLAT],
    cles: entre(
      couche(88, { bras: [0, 1, -0.2], avant: [-0.1, 1, -0.15] }),
      couche(88, { bras: [0, 1, -0.28], avant: [-0.1, -0.2, -1] }),
      DESCENDRE,
    ),
  },
  kickback: {
    porte: 'mains',
    ancre: [0.12, 0.35, 0.95],
    azimut: 62,
    cles: entre(
      penche({ bras: { bras: [0.08, 0.05, -1], avant: [0, -1, 0.15], prise: [0, 0, 1] } }),
      penche({ bras: { bras: [0.08, 0.1, -1], avant: [0, 0.05, -1], prise: [0, -1, 0] } }),
      { enHaut: 0.45 },
    ),
  },
} satisfies Record<string, Geste>;
