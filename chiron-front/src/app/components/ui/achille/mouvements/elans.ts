import { Cle, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { DEBOUT, MAIN_SUR_LA_HANCHE, debout, entre, penche, surLeBuste } from './postures';
import {
  RELEVE,
  SUR_LES_CLAVICULES,
  VERROUILLE,
  accroupi,
  auSol,
  extension,
} from './halterophilie';
import { PAS_ARRIERE, PAS_AVANT, marcher } from './tronc';

const POUCES_DEVANT: Triplet = [0, 0, 1];
const PAUMES_FACE_A_FACE: Triplet = [0, 0, -1];
const AUX_EPAULES = surLeBuste([0.2, 1.47, 0.14], [0.4, -0.7, 0.8], PAUMES_FACE_A_FACE);
const AU_DESSUS = surLeBuste([0.24, 2.05, -0.02], [1, 0, 0.1], PAUMES_FACE_A_FACE);
const PIEDS_LARGES: Jambe = { pied: [0.22, 0, 0], ouverture: 16, genou: [0.4, 0, 1] };

const chargesBasses = (brasDroit?: Bras): Pose => ({
  bassin: [0, 0.62, -0.26],
  penche: 58,
  dos: -4,
  tete: -20,
  bras: { main: [0.2, 0.36, 0.1], coude: [0.5, 0, -1], prise: POUCES_DEVANT },
  ...(brasDroit && { brasDroit }),
  jambe: PIEDS_LARGES,
});
const chargesEnElan = (brasDroit?: Bras): Pose =>
  debout({
    bassin: [0, 0.95, 0.01],
    penche: -4,
    haussement: 10,
    bras: { main: [0.21, 1.06, 0.18], coude: [0.8, 0.6, -0.4], prise: POUCES_DEVANT },
    ...(brasDroit && { brasDroit }),
    jambe: { ...PIEDS_LARGES, talon: 28 },
  });
const recevoir = (bras: Bras, hauteur: number, brasDroit?: Bras): Pose =>
  debout({
    bassin: [0, hauteur, hauteur < 0.85 ? -0.08 : 0],
    penche: hauteur < 0.85 ? 10 : 0,
    bras,
    ...(brasDroit && { brasDroit }),
    jambe: PIEDS_LARGES,
  });

const epauler = (brasDroit?: Bras): Cle[] => [
  { duree: 1.1, pause: 0.3, pose: chargesBasses(brasDroit) },
  { duree: 0.6, pose: chargesEnElan(brasDroit) },
  { duree: 0.3, pause: 0.1, pose: recevoir(AUX_EPAULES, 0.78, brasDroit) },
  { duree: 0.5, pause: 0.4, pose: recevoir(AUX_EPAULES, 0.9, brasDroit) },
];

const ARRACHE = surLeBuste([0.5, 1.92, -0.03], [1, 0, -0.4]);
const auxCuisses = (ecart: number): Bras => ({
  main: [ecart, ecart > 0.4 ? 0.9 : 0.81, 0.14],
  coude: [0.6, 0, -1],
});
const auxGenoux = (ecart: number): Pose => ({
  bassin: [0, 0.8, -0.26],
  penche: 52,
  dos: -4,
  tete: -18,
  bras: { main: [ecart, 0.5, 0.12], coude: [0.5, 0, -1] },
  jambe: DEBOUT,
});

const FENTE_DU_JETE: Pick<Pose, 'jambe' | 'jambeDroite'> = {
  jambe: { pied: [0.13, 0, 0.36], genou: [0.1, 0, 1] },
  jambeDroite: { pied: [0.13, 0, -0.48], talon: 42, genou: [0.05, -0.1, 1] },
};

const ramer = (assise: number, buste: number, main: Triplet, coude: Triplet): Pose => ({
  bassin: [0, 0.38, assise],
  penche: buste,
  tete: -buste / 2,
  bras: { main, coude },
  jambe: { pied: [0.1, 0.14, 0.62], talon: -24, genou: [0.15, 1, 0.1] },
});

const PENTE = 0.14;
const surTapis = (jambe: Jambe): Jambe => ({
  ...jambe,
  pied: [jambe.pied![0], 0.135 + jambe.pied![2] * PENTE, jambe.pied![2]],
  talon: (jambe.talon ?? 0) - 6,
});
const marcherEnPente = (avant: Jambe, arriere: Jambe, gauche: Bras, droit: Bras): Pose => ({
  ...marcher(surTapis(avant), surTapis(arriere)),
  bassin: [0, 0.99, 0],
  penche: 8,
  bras: gauche,
  brasDroit: droit,
});
const BRAS_AVANT: Bras = { bras: [0.18, -1, 0.35], avant: [0, -0.35, 1], prise: [0, 1, 0] };
const BRAS_ARRIERE: Bras = { bras: [0.2, -1, -0.45], avant: [0, -0.8, 0.6], prise: [0, 1, 0] };

const pasDeLOurs = (cote: number): Pose => {
  const mainAvancee: Bras = { main: [0.22, 0.045, 0.66], coude: [0.7, 0, -1], paume: [0, 0, 1] };
  const mainReculee: Bras = { main: [0.22, 0.045, 0.36], coude: [0.7, 0, -1], paume: [0, 0, 1] };
  const piedAvance: Jambe = { pied: [0.14, 0, -0.26], talon: 62, genou: [0.3, 0, 1] };
  const piedRecule: Jambe = { pied: [0.14, 0, -0.56], talon: 62, genou: [0.2, 0, 1] };
  return {
    bassin: [0, 0.6, -0.02],
    penche: 90,
    tete: -18,
    bras: cote > 0 ? mainAvancee : mainReculee,
    brasDroit: cote > 0 ? mainReculee : mainAvancee,
    jambe: cote > 0 ? piedRecule : piedAvance,
    jambeDroite: cote > 0 ? piedAvance : piedRecule,
  };
};

export const ELANS = {
  epauleCharges: { porte: 'mains', azimut: 46, cles: epauler() },
  epauleUnBras: { porte: 'mains', azimut: 46, cles: epauler(MAIN_SUR_LA_HANCHE) },
  epauleDeveloppeCharges: {
    porte: 'mains',
    azimut: 46,
    cles: [
      ...epauler(),
      { duree: 0.9, pause: 0.5, pose: recevoir(AU_DESSUS, 0.9) },
      { duree: 0.9, pose: recevoir(AUX_EPAULES, 0.9) },
    ],
  },
  epauleDeveloppeUnBras: {
    porte: 'mains',
    azimut: 46,
    cles: [
      ...epauler(MAIN_SUR_LA_HANCHE),
      { duree: 0.9, pause: 0.5, pose: recevoir(AU_DESSUS, 0.9, MAIN_SUR_LA_HANCHE) },
      { duree: 0.9, pose: recevoir(AUX_EPAULES, 0.9, MAIN_SUR_LA_HANCHE) },
    ],
  },
  arracheUnBras: {
    porte: 'mains',
    azimut: 46,
    cles: [
      { duree: 1.3, pause: 0.3, pose: chargesBasses(MAIN_SUR_LA_HANCHE) },
      { duree: 0.6, pose: chargesEnElan(MAIN_SUR_LA_HANCHE) },
      { duree: 0.4, pause: 0.15, pose: recevoir(AU_DESSUS, 0.76, MAIN_SUR_LA_HANCHE) },
      { duree: 0.5, pause: 0.5, pose: recevoir(AU_DESSUS, 0.9, MAIN_SUR_LA_HANCHE) },
    ],
  },
  epauleDeveloppeBarre: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.6, pause: 0.5, pose: auSol(0.3) },
      { duree: 0.8, pose: extension(0.3) },
      {
        duree: 0.35,
        pause: 0.1,
        pose: { ...accroupi(SUR_LES_CLAVICULES), bassin: [0, 0.76, -0.1], penche: 12 },
      },
      { duree: 0.5, pause: 0.3, pose: RELEVE(SUR_LES_CLAVICULES) },
      { duree: 1.1, pause: 0.5, pose: RELEVE(VERROUILLE) },
      { duree: 0.9, pose: RELEVE(SUR_LES_CLAVICULES) },
    ],
  },
  epauleDesHanches: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.1, pause: 0.35, pose: auxGenoux(0.3) },
      { duree: 0.55, pose: extension(0.3) },
      { duree: 0.4, pause: 0.2, pose: accroupi(SUR_LES_CLAVICULES) },
      { duree: 0.9, pause: 0.5, pose: RELEVE(SUR_LES_CLAVICULES) },
      { duree: 0.9, pause: 0.2, pose: debout({ bras: auxCuisses(0.3) }) },
    ],
  },
  arracheDesHanches: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.1, pause: 0.35, pose: auxGenoux(0.5) },
      { duree: 0.55, pose: extension(0.5) },
      { duree: 0.45, pause: 0.3, pose: accroupi(ARRACHE) },
      { duree: 0.9, pause: 0.5, pose: RELEVE(ARRACHE) },
      { duree: 1.1, pause: 0.2, pose: debout({ bras: auxCuisses(0.5) }) },
    ],
  },
  tirageDEpaule: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.4, pause: 0.5, pose: auSol(0.3) },
      { duree: 1, pause: 0.25, pose: { ...extension(0.3), haussement: 18 } },
    ],
  },
  tirageDArrache: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.4, pause: 0.5, pose: auSol(0.52) },
      { duree: 1, pause: 0.25, pose: { ...extension(0.5), haussement: 18 } },
    ],
  },
  jeteFendu: {
    porte: 'mains',
    azimut: 52,
    cles: [
      { duree: 0.9, pause: 0.4, pose: RELEVE(SUR_LES_CLAVICULES) },
      { duree: 0.4, pose: debout({ bassin: [0, 0.79, -0.03], bras: SUR_LES_CLAVICULES }) },
      {
        duree: 0.4,
        pause: 0.5,
        pose: { bassin: [0, 0.7, -0.06], penche: 2, bras: VERROUILLE, ...FENTE_DU_JETE },
      },
      { duree: 0.8, pause: 0.5, pose: RELEVE(VERROUILLE) },
    ],
  },
  swingUnBras: {
    porte: 'mains',
    azimut: 58,
    cles: [
      {
        duree: 0.75,
        pose: {
          bassin: [0, 0.76, -0.24],
          penche: 62,
          tete: -24,
          torsion: -6,
          bras: { main: [0.04, 0.62, -0.1], coude: [1, 0, 0], prise: [-1, 0, 0] },
          brasDroit: { bras: [0.45, -0.6, -0.9], avant: [0.1, -0.6, -0.8], paume: [0, -0.5, -1] },
          jambe: { pied: [0.24, 0, 0], ouverture: 18, genou: [0.4, 0, 1] },
        },
      },
      {
        duree: 0.7,
        pause: 0.08,
        pose: debout({
          bassin: [0, 0.87, 0.02],
          penche: -4,
          bras: { main: [0.1, 1.36, 0.55], coude: [1, -0.4, 0], prise: [-1, 0, 0] },
          brasDroit: { bras: [0.55, -1, 0.1], avant: [0.2, -0.9, 0.4], paume: [0, -1, 0.3] },
          jambe: { pied: [0.24, 0, 0], ouverture: 18, genou: [0.4, 0, 1] },
        }),
      },
    ],
  },
  lancerAuSol: {
    porte: 'jointes',
    azimut: 58,
    cles: [
      {
        duree: 0.9,
        pause: 0.15,
        pose: debout({
          bassin: [0, 0.97, 0],
          penche: -6,
          bras: surLeBuste([0.13, 1.95, 0.05], [1, 0, 0.4], [0, 0, -1]),
          jambe: { ...DEBOUT, talon: 26 },
        }),
      },
      {
        duree: 0.35,
        pause: 0.3,
        pose: penche({
          bassin: [0, 0.6, -0.26],
          penche: 66,
          dos: 14,
          bras: { main: [0.13, 0.24, 0.36], coude: [1, 0.2, -0.4], prise: [0, 0.3, 1] },
        }),
      },
    ],
  },
  lancerAuMur: {
    porte: 'jointes',
    azimut: 45,
    cles: [
      {
        duree: 1.2,
        pause: 0.1,
        pose: {
          ...accroupi(surLeBuste([0.13, 1.34, 0.22], [0.6, -1, 0.2], [0, 1, 0])),
          bassin: [0, 0.46, -0.22],
        },
      },
      {
        duree: 0.6,
        pause: 0.2,
        pose: debout({
          bassin: [0, 0.95, 0.02],
          bras: surLeBuste([0.13, 1.93, 0.18], [1, 0, 0.3], [0, 0.4, -1]),
          jambe: { ...DEBOUT, talon: 26 },
        }),
      },
    ],
  },
  rameur: {
    porte: 'mains',
    sansColonne: true,
    azimut: 66,
    ancre: [0, 0.5, 1.15],
    decor: [
      { type: 'banc', de: [0, 0.25, 0.7], a: [0, 0.25, -0.75], largeur: 0.14 },
      { type: 'caisson', lieu: [0, 0.3, 1.2], taille: [0.3, 0.6, 0.24] },
      { type: 'caisson', lieu: [0, 0.22, 0.88], taille: [0.42, 0.38, 0.04] },
    ],
    cles: [
      { duree: 0.9, pause: 0.05, pose: ramer(0.2, 24, [0.18, 0.62, 0.86], [1, -0.4, 0]) },
      { duree: 0.6, pose: ramer(-0.18, 10, [0.18, 0.66, 0.4], [1, -0.4, 0]) },
      { duree: 0.35, pause: 0.1, pose: ramer(-0.2, -18, [0.18, 0.66, -0.12], [0.8, -0.2, -1]) },
      { duree: 0.5, pose: ramer(-0.18, 14, [0.18, 0.64, 0.42], [1, -0.4, 0]) },
    ],
  },
  tirageDeSki: {
    porte: 'jointes',
    azimut: 60,
    ancre: [0.14, 2.1, 0.62],
    cles: entre(
      debout({
        penche: 6,
        bras: surLeBuste([0.2, 1.82, 0.36], [1, -0.4, 0.4], [0, 0.2, -1]),
      }),
      {
        bassin: [0, 0.76, -0.24],
        penche: 46,
        dos: 16,
        tete: -10,
        bras: surLeBuste([0.26, 0.92, 0.0], [0.6, 0.2, -1], [0, 0.2, 1]),
        jambe: DEBOUT,
      },
      { aller: 0.7, retour: 1, enHaut: 0.05, enBas: 0.05 },
    ),
  },
  marche: {
    azimut: 62,
    cles: [
      {
        duree: 0.55,
        pose: { ...marcher(PAS_AVANT, PAS_ARRIERE), bras: BRAS_ARRIERE, brasDroit: BRAS_AVANT },
      },
      {
        duree: 0.55,
        pose: { ...marcher(PAS_ARRIERE, PAS_AVANT), bras: BRAS_AVANT, brasDroit: BRAS_ARRIERE },
      },
    ],
  },
  marcheInclinee: {
    azimut: 62,
    decor: [
      {
        type: 'banc',
        de: [0, 0.06 + 0.72 * PENTE, 0.72],
        a: [0, 0.06 - 0.72 * PENTE, -0.72],
        largeur: 0.58,
        dossier: true,
      },
    ],
    cles: [
      { duree: 0.55, pose: marcherEnPente(PAS_AVANT, PAS_ARRIERE, BRAS_ARRIERE, BRAS_AVANT) },
      { duree: 0.55, pose: marcherEnPente(PAS_ARRIERE, PAS_AVANT, BRAS_AVANT, BRAS_ARRIERE) },
    ],
  },
  marcheUnCote: {
    porte: 'mains',
    azimut: 40,
    cles: (
      [
        [PAS_AVANT, PAS_ARRIERE],
        [PAS_ARRIERE, PAS_AVANT],
      ] as const
    ).map(([gauche, droite]) => ({
      duree: 0.7,
      pose: {
        ...marcher(gauche, droite),
        brasDroit: { bras: [0.3, -1, 0], avant: [0.12, -1, 0.2], paume: [0, -1, 0.1] },
      },
    })),
  },
  marcheHexagonale: {
    porte: 'mains',
    azimut: 50,
    cles: (
      [
        [PAS_AVANT, PAS_ARRIERE],
        [PAS_ARRIERE, PAS_AVANT],
      ] as const
    ).map(([gauche, droite]) => ({
      duree: 0.7,
      pose: {
        ...marcher(gauche, droite),
        bras: { bras: [0.24, -1, 0], avant: [0.14, -1, 0.05], prise: POUCES_DEVANT },
      },
    })),
  },
  marcheDeLOurs: {
    azimut: 55,
    cles: [
      { duree: 0.6, pose: pasDeLOurs(1) },
      { duree: 0.6, pose: pasDeLOurs(-1) },
    ],
  },
} satisfies Record<string, Geste>;
