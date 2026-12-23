import { Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  DEBOUT,
  FENDU,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  bancVentral,
  debout,
  enPlanche,
  entre,
  penche,
  surLeBuste,
  suspendu,
} from './postures';
import { BARRE_FIXE, rowing, tireurAssis, traction } from './tirage';
import { MAINS_AUX_TEMPES } from './tronc';

const PAUMES_FACE_A_FACE: Triplet = [0, 0, -1];
const NEUTRE: Triplet = [0, 1, 0];
const POUCES_DEVANT: Triplet = [0, 0, 1];
const TIRER = { enHaut: 0.35 };
const SOULEVER = { aller: 1.5, retour: 1.6, enHaut: 0.45 };
const COUDES_DERRIERE: Triplet = [0.5, 0, -1];

const TIRAGE_HAUT: Decor[] = [
  { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.22] },
  { type: 'boudin', membre: 'cuisses', devant: 0.15 },
];

const tirer = (ecart: number, prise?: Triplet): Geste['cles'] =>
  entre(
    assis({ penche: -4, bras: { main: [ecart, 1.68, 0.1], coude: [1, -0.4, 0.2], prise } }),
    assis({
      penche: -16,
      dos: -8,
      tete: 4,
      bras: { main: [ecart, 1.07, 0.16], coude: [0.6, -1, -0.3], prise },
    }),
  );

const POITRINE_CALEE: Decor[] = [
  TABOURET,
  { type: 'banc', de: [0, 0.76, 0.2], a: [0, 1.12, 0.2], dossier: true },
];

const VENTRAL: Triplet = [0, 0.82, -0.2];
const surLeVentre = (bras: Bras): Pose => ({
  bassin: VENTRAL,
  penche: 50,
  tete: -14,
  bras,
  jambe: { pied: [0.18, 0, -0.56], talon: 40, genou: [0.1, 0, 1] },
});

const surBancHaut = (bras: Bras): Pose => ({
  bassin: [0, 1.08, 0],
  penche: 90,
  tete: -12,
  bras,
  jambe: { cuisse: [0.05, -0.02, -1], tibia: [0, 0.02, -1], genou: [0, -1, 0] },
});
const BANC_HAUT: Decor = { type: 'banc', de: [0, 0.89, -0.72], a: [0, 0.89, 0.62], largeur: 0.26 };

const jambesDansLeVide = (gauche: Triplet, droite = gauche): Pose => {
  const jambe = (direction: Triplet): Jambe => ({
    cuisse: direction,
    tibia: direction,
    genou: [0, -1, 0.3],
  });
  return {
    bassin: [0, 1.02, -0.02],
    penche: 90,
    tete: -12,
    bras: { main: [0.21, 0.83, 0.5], coude: [1, 0.2, -0.4], prise: POUCES_DEVANT },
    jambe: jambe(gauche),
    jambeDroite: jambe(droite),
  };
};
const TABLE: Decor = { type: 'banc', de: [0, 0.83, 0.08], a: [0, 0.83, 0.86], largeur: 0.4 };

const MAIN_SUR_LA_CUISSE: Bras = {
  main: [0.13, 0.62, 0.16],
  coude: [1, 0.2, -0.4],
  paume: [0, -0.9, 0.4],
};
const FENDU_A_DROITE = { jambe: FENDU.jambeDroite, jambeDroite: FENDU.jambe };
const unBras = (bras: Bras): Pose =>
  penche({ penche: 62, bras, brasDroit: MAIN_SUR_LA_CUISSE, ...FENDU_A_DROITE });

const PLANCHE_HAUTE = enPlanche(0.79, { mains: 0.19, ecart: 0.2 });
const planche = (gauche: boolean, droite: boolean): Pose => {
  const bras = (tire: boolean): Bras => ({
    main: tire ? [0.2, 0.68, 0.24] : [0.2, 0.235, 0.48],
    coude: tire ? [0.3, 1, -0.8] : [0.6, 0, -1],
    prise: POUCES_DEVANT,
  });
  return {
    ...PLANCHE_HAUTE,
    torsion: gauche ? 8 : droite ? -8 : 0,
    bras: bras(gauche),
    brasDroit: bras(droite),
    jambe: { ...PLANCHE_HAUTE.jambe, pied: [0.26, 0, PLANCHE_HAUTE.jambe.pied![2]] },
  };
};

const MAIN_SUR_LE_BOUDIN: Bras = {
  main: [0.2, 0.74, 0.3],
  coude: [1, 0, -0.6],
  paume: [0, -0.3, 1],
};
const MAIN_SUR_LE_GENOU: Bras = {
  main: [0.2, 0.66, 0.22],
  coude: [1, 0, -0.6],
  paume: [0, -0.35, 1],
};
const surElever = (pose: Pose, hauteur: number): Pose => {
  const monter = ([x, y, z]: Triplet): Triplet => [x, y + hauteur, z];
  return {
    ...pose,
    bassin: monter(pose.bassin),
    bras: { ...pose.bras, main: monter(pose.bras.main!) },
    jambe: { ...pose.jambe, pied: monter(pose.jambe.pied!) },
  };
};

const RATELIER: Decor[] = [-0.79, 0.79].map((x) => ({
  type: 'caisson',
  lieu: [x, 0.145, 0.12],
  taille: [0.24, 0.29, 0.44],
}));

const JAMBES_ECARTEES: Jambe = { pied: [0.25, 0, 0], ouverture: 16, genou: [0.4, 0, 1] };

export const DOS = {
  tirageNuque: {
    porte: 'mains',
    azimut: 145,
    ancre: [0, 2.35, 0],
    decor: TIRAGE_HAUT,
    cles: entre(
      assis({ penche: 6, bras: { main: [0.46, 1.64, 0.02], coude: [1, -0.4, 0] } }),
      assis({
        penche: 12,
        tete: 14,
        bras: { main: [0.46, 1.2, -0.1], coude: [0.8, -1, 0] },
      }),
    ),
  },
  tirageSerre: {
    porte: 'mains',
    azimut: 145,
    ancre: [0, 2.35, 0.24],
    decor: TIRAGE_HAUT,
    cles: tirer(0.2),
  },
  tirageNeutre: {
    porte: 'mains',
    azimut: 145,
    ancre: [0, 2.35, 0.24],
    decor: TIRAGE_HAUT,
    cles: tirer(0.11, PAUMES_FACE_A_FACE),
  },
  rowingMachine: {
    porte: 'mains',
    azimut: 140,
    pivot: [0.3, 1.95, 0.55],
    decor: POITRINE_CALEE,
    cles: entre(
      assis({ bras: surLeBuste([0.26, 1.32, 0.55], [0.8, -0.6, 0], NEUTRE) }),
      assis({ bras: surLeBuste([0.28, 1.28, 0.1], [0.4, -0.4, -1], NEUTRE) }),
      TIRER,
    ),
  },
  rowingHautMachine: {
    porte: 'mains',
    azimut: 140,
    pivot: [0.34, 2.15, 0.85],
    decor: TIRAGE_HAUT,
    cles: entre(
      assis({ penche: 6, bras: surLeBuste([0.32, 1.86, 0.36], [1, -0.5, 0.2]) }),
      assis({ penche: -6, bras: surLeBuste([0.36, 1.4, 0.16], [0.6, -1, -0.5]) }),
      TIRER,
    ),
  },
  rowingUnBrasMachine: {
    porte: 'mains',
    azimut: 140,
    pivot: [0.3, 1.95, 0.55],
    decor: POITRINE_CALEE,
    cles: entre(
      assis({
        torsion: -6,
        bras: surLeBuste([0.26, 1.32, 0.55], [0.8, -0.6, 0], NEUTRE),
        brasDroit: surLeBuste([0.26, 1.32, 0.55], [0.8, -0.6, 0], NEUTRE),
      }),
      assis({
        torsion: 10,
        bras: surLeBuste([0.28, 1.28, 0.1], [0.4, -0.4, -1], NEUTRE),
        brasDroit: surLeBuste([0.26, 1.32, 0.55], [0.8, -0.6, 0], NEUTRE),
      }),
      TIRER,
    ),
  },
  tirageUnBras: {
    porte: 'mains',
    azimut: 145,
    ancre: [0.14, 2.35, 0.2],
    ancreUnique: true,
    decor: TIRAGE_HAUT,
    cles: entre(
      assis({
        penche: -4,
        flanc: -6,
        bras: { main: [0.16, 1.7, 0.1], coude: [1, -0.4, 0.3], prise: PAUMES_FACE_A_FACE },
        brasDroit: MAIN_SUR_LE_BOUDIN,
      }),
      assis({
        penche: -10,
        flanc: 5,
        bras: { main: [0.21, 1.12, 0.14], coude: [0.4, -1, -0.4], prise: PAUMES_FACE_A_FACE },
        brasDroit: MAIN_SUR_LE_BOUDIN,
      }),
    ),
  },
  tirageHorizontalUnBras: {
    porte: 'mains',
    azimut: 60,
    ancre: [0.08, 0.62, 1.35],
    ancreUnique: true,
    decor: [
      { type: 'banc', de: [0, 0.35, 0.24], a: [0, 0.35, -0.4] },
      { type: 'caisson', lieu: [0, 0.2, 0.76], taille: [0.56, 0.4, 0.05] },
    ],
    cles: entre(
      {
        ...tireurAssis({ main: [0.1, 0.86, 0.64], coude: [0.8, -0.5, 0], prise: NEUTRE }, 16),
        torsion: -10,
        brasDroit: MAIN_SUR_LE_GENOU,
      },
      {
        ...tireurAssis({ main: [0.2, 0.82, 0.1], coude: [0.4, -0.3, -1], prise: NEUTRE }, -2),
        torsion: 12,
        brasDroit: MAIN_SUR_LE_GENOU,
      },
      { enHaut: 0.4 },
    ),
  },
  rowingDeboutSurBanc: {
    porte: 'mains',
    azimut: 58,
    decor: [{ type: 'banc', de: [0, 0.38, 0.42], a: [0, 0.38, -0.62], largeur: 0.42 }],
    cles: rowing(0.34).map(({ pose, ...rythme }) => ({ ...rythme, pose: surElever(pose, 0.42) })),
  },
  shrugArriere: {
    porte: 'mains',
    azimut: 145,
    cles: ([-3, 14] as const).map((haussement) => ({
      duree: 1,
      pause: 0.4,
      pose: debout({
        haussement,
        bras: { bras: [0.12, -1, -0.34], avant: [0.02, -1, -0.12], prise: [-1, 0, 0] },
      }),
    })),
  },
  tractionNeutre: {
    azimut: 150,
    decor: [{ type: 'barreFixe', hauteur: 2.32, z: 0.02, poignees: 0.22 }],
    cles: traction(0.22, PAUMES_FACE_A_FACE),
  },
  tractionAssistee: {
    azimut: 32,
    decor: [...BARRE_FIXE, { type: 'assistance', hauteur: 2.32 }],
    cles: traction(0.42),
  },
  tractionScapulaire: {
    azimut: 150,
    decor: BARRE_FIXE,
    cles: entre(
      suspendu({ haussement: 12 }),
      suspendu({ bassin: [0, 1.19, -0.05], penche: 8, dos: -8, haussement: -8 }),
      { enHaut: 0.5 },
    ),
  },
  suspension: { azimut: 32, decor: BARRE_FIXE, cles: [{ duree: 1, pose: suspendu() }] },
  rowingEnPlanche: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 0.9, pause: 0.2, pose: planche(false, false) },
      { duree: 0.8, pause: 0.25, pose: planche(true, false) },
      { duree: 0.9, pause: 0.2, pose: planche(false, false) },
      { duree: 0.8, pause: 0.25, pose: planche(false, true) },
    ],
  },
  rowingPendlay: {
    porte: 'mains',
    azimut: 58,
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 0.7 : 1.1,
      pause: tire ? 0.15 : 0.5,
      pose: penche({
        bassin: [0, 0.82, -0.3],
        penche: 86,
        bras: {
          main: tire ? [0.36, 0.7, 0.17] : [0.36, 0.25, 0.2],
          coude: tire ? [0.8, 1, -0.5] : [0.8, 0.3, -1],
        },
      }),
    })),
  },
  rowingYates: {
    porte: 'mains',
    azimut: 58,
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 1.1 : 1.5,
      pause: 0.3,
      pose: penche({
        bassin: [0, 0.86, -0.12],
        penche: 38,
        tete: -14,
        bras: {
          main: tire ? [0.3, 0.98, 0.2] : [0.3, 0.7, 0.26],
          coude: [0.6, 0.4, -1],
        },
      }),
    })),
  },
  rowingSurBanc: {
    porte: 'mains',
    azimut: 60,
    decor: [BANC_HAUT],
    cles: entre(
      surBancHaut({ main: [0.36, 0.5, 0.5], coude: [0.8, 0.4, -0.6] }),
      surBancHaut({ main: [0.36, 0.86, 0.36], coude: [0.8, 1, -0.4] }),
      TIRER,
    ),
  },
  rowingIncline: {
    porte: 'mains',
    azimut: 58,
    decor: [bancVentral(VENTRAL, 50)],
    cles: entre(
      surLeVentre({ main: [0.24, 0.55, 0.28], coude: [0.8, 0.2, -1], prise: POUCES_DEVANT }),
      surLeVentre({ main: [0.27, 0.9, 0.08], coude: [0.5, 0.8, -1], prise: POUCES_DEVANT }),
      TIRER,
    ),
  },
  rowingCoudesOuverts: {
    porte: 'mains',
    azimut: 34,
    decor: [bancVentral(VENTRAL, 50)],
    cles: entre(
      surLeVentre({ main: [0.24, 0.55, 0.28], coude: [1, 0, 0] }),
      surLeVentre({ main: [0.5, 0.86, 0.3], coude: [1, 1, 0] }),
      TIRER,
    ),
  },
  rowingLandmine: {
    porte: 'jointes',
    azimut: 58,
    ancre: [0, 0.03, -1.15],
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 1.1 : 1.5,
      pause: 0.3,
      pose: penche({
        penche: 54,
        jambe: JAMBES_ECARTEES,
        bras: {
          main: tire ? [0.06, 0.78, 0.2] : [0.06, 0.52, 0.32],
          coude: [0.6, 0.7, -1],
          prise: POUCES_DEVANT,
        },
      }),
    })),
  },
  rowingUnBrasLibre: {
    porte: 'mains',
    azimut: 50,
    cles: entre(
      unBras({ main: [0.2, 0.5, 0.2], coude: [0.4, 0.3, -1], prise: POUCES_DEVANT }),
      unBras({ main: [0.23, 0.86, 0.02], coude: [0.3, 1, -0.8], prise: POUCES_DEVANT }),
      TIRER,
    ),
  },
  rowingPoulieDebout: {
    porte: 'mains',
    azimut: 60,
    ancre: [0, 0.95, 1.35],
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 1.1 : 1.6,
      pause: 0.35,
      pose: debout({
        bassin: [0, 0.83, -0.14],
        penche: tire ? 6 : 16,
        bras: tire
          ? { main: [0.09, 1.06, 0.12], coude: [0.5, -0.4, -1], prise: NEUTRE }
          : { main: [0.08, 1.1, 0.62], coude: [0.8, -0.6, 0], prise: NEUTRE },
      }),
    })),
  },
  rowingPoulieUnBras: {
    porte: 'mains',
    azimut: 60,
    ancre: [0.2, 0.95, 1.35],
    ancreUnique: true,
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 1.1 : 1.6,
      pause: 0.35,
      pose: debout({
        bassin: [0, 0.85, -0.12],
        penche: 10,
        torsion: tire ? 14 : -10,
        bras: tire
          ? surLeBuste([0.24, 1.12, 0.1], [0.3, -0.4, -1], NEUTRE)
          : surLeBuste([0.18, 1.3, 0.55], [0.8, -0.6, 0], NEUTRE),
        brasDroit: MAIN_SUR_LA_HANCHE,
      }),
    })),
  },
  tirageEntreLesJambes: {
    porte: 'jointes',
    azimut: 62,
    ancre: [0.02, 0.32, -1.15],
    cles: entre(
      {
        bassin: [0, 0.78, -0.24],
        penche: 66,
        tete: -24,
        bras: { main: [0.05, 0.6, -0.08], coude: [1, 0, 0], prise: POUCES_DEVANT },
        jambe: JAMBES_ECARTEES,
      },
      debout({
        bassin: [0, 0.875, 0.02],
        penche: -3,
        bras: { main: [0.05, 0.82, 0.24], coude: [1, 0, -0.4], prise: POUCES_DEVANT },
        jambe: JAMBES_ECARTEES,
      }),
      SOULEVER,
    ),
  },
  souleveHexagonal: {
    porte: 'mains',
    azimut: 50,
    cles: entre(
      {
        bassin: [0, 0.55, -0.2],
        penche: 46,
        dos: -4,
        tete: -16,
        bras: { main: [0.3, 0.235, 0.02], coude: COUDES_DERRIERE, prise: POUCES_DEVANT },
        jambe: DEBOUT,
      },
      debout({ bras: { main: [0.3, 0.81, 0.02], coude: COUDES_DERRIERE, prise: POUCES_DEVANT } }),
      SOULEVER,
    ),
  },
  shrugHexagonal: {
    porte: 'mains',
    azimut: 35,
    cles: ([-3, 15] as const).map((haussement) => ({
      duree: 1,
      pause: 0.4,
      pose: debout({
        haussement,
        bras: { bras: [0.2, -1, 0], avant: [0.14, -1, 0.06], prise: POUCES_DEVANT },
      }),
    })),
  },
  souleveArriere: {
    porte: 'mains',
    azimut: 66,
    cles: entre(
      {
        bassin: [0, 0.52, -0.06],
        penche: 30,
        dos: -4,
        tete: -8,
        bras: { main: [0.28, 0.33, -0.3], coude: [0.6, 0, -1], prise: [-1, 0, 0] },
        jambe: { ...DEBOUT, talon: 12 },
      },
      debout({ bras: { main: [0.28, 0.8, -0.17], coude: [0.6, 0, -1], prise: [-1, 0, 0] } }),
      SOULEVER,
    ),
  },
  souleveDuRatelier: {
    porte: 'mains',
    azimut: 50,
    decor: RATELIER,
    cles: entre(
      {
        bassin: [0, 0.77, -0.27],
        penche: 48,
        dos: -4,
        tete: -18,
        bras: { main: [0.3, 0.5, 0.12], coude: COUDES_DERRIERE },
        jambe: DEBOUT,
      },
      debout({ bras: { main: [0.3, 0.81, 0.13], coude: COUDES_DERRIERE } }),
      SOULEVER,
    ),
  },
  souleveEnDeficit: {
    porte: 'mains',
    azimut: 50,
    decor: [{ type: 'caisson', lieu: [0, 0.04, 0.02], taille: [0.62, 0.08, 0.5] }],
    cles: entre(
      {
        bassin: [0, 0.56, -0.32],
        penche: 66,
        dos: -4,
        tete: -22,
        bras: { main: [0.3, 0.235, 0.1], coude: COUDES_DERRIERE },
        jambe: { ...DEBOUT, pied: [0.13, 0.08, -0.02] },
      },
      debout({
        bassin: [0, 0.994, 0],
        bras: { main: [0.3, 0.89, 0.13], coude: COUDES_DERRIERE },
        jambe: { ...DEBOUT, pied: [0.13, 0.08, -0.02] },
      }),
      SOULEVER,
    ),
  },
  souleveArrache: {
    porte: 'mains',
    azimut: 50,
    cles: entre(
      {
        bassin: [0, 0.5, -0.28],
        penche: 62,
        dos: -4,
        tete: -22,
        bras: { main: [0.52, 0.235, 0.1], coude: COUDES_DERRIERE },
        jambe: DEBOUT,
      },
      debout({ bras: { main: [0.52, 0.89, 0.13], coude: COUDES_DERRIERE } }),
      SOULEVER,
    ),
  },
  souleveSumoKettlebell: {
    porte: 'jointes',
    azimut: 35,
    cles: entre(
      {
        bassin: [0, 0.5, -0.18],
        penche: 44,
        dos: -4,
        tete: -14,
        bras: { main: [0.05, 0.25, 0.06], coude: [1, 0, -0.3], prise: [-1, 0, 0] },
        jambe: { pied: [0.36, 0, -0.02], ouverture: 34, genou: [0.9, 0, 0.8] },
      },
      debout({
        bassin: [0, 0.82, 0],
        bras: { main: [0.05, 0.77, 0.27], coude: [1, 0, -0.3], prise: [-1, 0, 0] },
        jambe: { pied: [0.36, 0, -0.02], ouverture: 34, genou: [0.9, 0, 0.8] },
      }),
      SOULEVER,
    ),
  },
  goodMorningLibre: {
    azimut: 62,
    cles: entre(
      debout({ bras: MAINS_AUX_TEMPES }),
      {
        bassin: [0, 0.86, -0.22],
        penche: 72,
        dos: -4,
        tete: -22,
        bras: MAINS_AUX_TEMPES,
        jambe: DEBOUT,
      },
      { aller: 1.8, retour: 1.3 },
    ),
  },
  extensionInversee: {
    azimut: 66,
    decor: [TABLE],
    cles: entre(jambesDansLeVide([0.04, -1, 0.02]), jambesDansLeVide([0.04, 0.1, -1]), {
      enHaut: 0.4,
    }),
  },
  battementsSurLeVentre: {
    azimut: 66,
    decor: [TABLE],
    cles: entre(
      jambesDansLeVide([0.04, 0.28, -1], [0.04, -0.2, -1]),
      jambesDansLeVide([0.04, -0.2, -1], [0.04, 0.28, -1]),
      { aller: 0.45, retour: 0.45, enHaut: 0, enBas: 0 },
    ),
  },
} satisfies Record<string, Geste>;
