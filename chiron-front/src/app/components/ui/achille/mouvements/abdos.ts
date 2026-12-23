import { Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { TABOURET, allonge, assis, debout, enPlanche, entre, surLeBuste } from './postures';
import { BARRE_SUR_LE_DOS } from './jambes';
import { BANC_DECLINE, surParalleles } from './poussee';
import { GENOUX_PLIES, MAINS_AUX_TEMPES, PLANCHE_SUR_LES_COUDES } from './tronc';

const MONTER = { aller: 1.3, retour: 1.7 };
const VERS_L_ARRIERE: Bras = { bras: [0.12, 0.5, -1], avant: [0, 0.4, -1], paume: [0, 0.3, -1] };
const VERS_LES_PIEDS: Bras = { bras: [0.12, 0.35, 1], avant: [0, 0.4, 1], paume: [0, 0.3, 1] };
const droite = (direction: Triplet): Jambe => ({
  cuisse: direction,
  tibia: direction,
  genou: [0, 1, 0],
  pointe: [0, 0.8, 1],
});

const surLeFlanc = (hanches: number): Pose => ({
  bassin: [0, hanches, 0],
  roulis: 77,
  tete: 0,
  bras: { bras: [0.1, 1, 0.05], avant: [0, 1, 0], paume: [0, 1, 0] },
  brasDroit: { bras: [0.06, -1, 0], avant: [0, -0.05, 1], paume: [0, 0, 1] },
  jambe: { cuisse: [1, -0.2, 0], tibia: [1, -0.2, 0.02], genou: [0, 0, 1], pointe: [0.2, 0, 1] },
  jambeDroite: {
    cuisse: [-1, -0.24, 0],
    tibia: [-1, -0.24, 0.02],
    genou: [0, 0, 1],
    pointe: [-0.2, 0, 1],
  },
});

const surLeDecline = (reste: Partial<Pose>): Pose => ({
  bassin: [0, 0.62, 0],
  penche: -104,
  tete: 10,
  bras: MAINS_AUX_TEMPES,
  jambe: { cuisse: [0.14, 0.3, 1], tibia: [0, -1, 0.1] },
  ...reste,
});
const PIEDS_CALES: Decor[] = [
  ...BANC_DECLINE,
  { type: 'boudin', membre: 'chevilles', devant: 0.1 },
];

const enAppui = (jambe: Jambe, reste: Partial<Pose> = {}): Pose => ({
  ...surParalleles(1.2, 0),
  jambe,
  ...reste,
});
const PARALLELES: Decor[] = [{ type: 'paralleles', hauteur: 1.18, z: 0, ecart: 0.6 }];
const JAMBES_PENDANTES: Jambe = { cuisse: [0.05, -1, 0.05], tibia: [0, -1, -0.05] };

const JAMBE_EN_PLANCHE = enPlanche(0.6).jambe;
const GENOU_AU_COUDE: Jambe = {
  cuisse: [1, -0.1, 0.6],
  tibia: [0.1, -0.2, -1],
  genou: [1, 0, 0.4],
};

const assisEnEquilibre = (penche: number, jambe: Jambe): Pose => ({
  bassin: [0, 0.56, 0],
  penche,
  dos: 14,
  bras: { main: [0.21, 0.5, -0.16], coude: [0.4, 0.2, -1], prise: [0, 0, 1] },
  jambe,
});

const COTE_CHARGE: Bras = { bras: [0.12, -1, 0.02], avant: [0.05, -1, 0.06], prise: [0, 0, 1] };
const MAIN_A_LA_TEMPE: Bras = {
  main: [0.18, 1.58, 0.06],
  coude: [1, 0.3, -0.1],
  avecLeBuste: true,
  paume: [-0.35, 0.9, -0.3],
};

export const ABDOS = {
  plancheLaterale: { azimut: 25, cles: [{ duree: 1, pose: surLeFlanc(0.25) }] },
  gainageCreux: {
    azimut: 62,
    cles: [
      {
        duree: 1,
        pose: allonge({
          penche: -80,
          dos: 24,
          bras: VERS_L_ARRIERE,
          jambe: droite([0.04, 0.24, 1]),
        }),
      },
    ],
  },
  couteau: {
    azimut: 62,
    cles: entre(
      allonge({ bras: VERS_L_ARRIERE, jambe: droite([0.04, 0.06, 1]) }),
      allonge({
        penche: -52,
        dos: 26,
        bras: VERS_LES_PIEDS,
        jambe: droite([0.04, 0.85, 0.8]),
      }),
      MONTER,
    ),
  },
  crunchGroupe: {
    azimut: 62,
    cles: entre(
      allonge({ bras: VERS_L_ARRIERE, jambe: droite([0.04, 0.1, 1]) }),
      allonge({
        penche: -62,
        dos: 40,
        bras: VERS_LES_PIEDS,
        jambe: { cuisse: [0.06, 0.95, 0.35], tibia: [0, -0.35, 1] },
      }),
      MONTER,
    ),
  },
  touchesDeTalons: {
    azimut: 30,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 0.8,
      pause: 0.15,
      pose: allonge({
        penche: -80,
        dos: 30,
        flanc: cote * 24,
        bras: { bras: [0.35, -0.12, 1], avant: [0.15, -0.1, 1], paume: [0, -0.1, 1] },
        jambe: GENOUX_PLIES,
      }),
    })),
  },
  jambesAuBanc: {
    azimut: 62,
    decor: [{ type: 'banc', de: [0, 0.4, 0.3], a: [0, 0.4, -0.62] }],
    cles: entre(
      assisEnEquilibre(-34, droite([0.04, 0.02, 1])),
      assisEnEquilibre(-14, { cuisse: [0.05, 0.85, 0.7], tibia: [0, -0.62, 0.8] }),
      MONTER,
    ),
  },
  crunchDecline: {
    azimut: 62,
    decor: PIEDS_CALES,
    cles: entre(surLeDecline({}), surLeDecline({ penche: -94, dos: 42 }), { enHaut: 0.35 }),
  },
  releveDecline: {
    azimut: 62,
    decor: PIEDS_CALES,
    cles: entre(surLeDecline({}), surLeDecline({ penche: -26, dos: 32, tete: 4 }), MONTER),
  },
  releveDeveloppe: {
    porte: 'mains',
    azimut: 62,
    decor: PIEDS_CALES,
    cles: entre(
      surLeDecline({ bras: surLeBuste([0.34, 1.32, 0.17], [0.8, -1, -0.4]) }),
      surLeDecline({ penche: -14, dos: 8, bras: surLeBuste([0.36, 1.97, 0], [1, 0, 0.1]) }),
      { aller: 1.6, retour: 1.9, enHaut: 0.35 },
    ),
  },
  hanchesHautes: {
    azimut: 60,
    cles: entre(
      PLANCHE_SUR_LES_COUDES,
      {
        ...PLANCHE_SUR_LES_COUDES,
        bassin: [0, 0.68, -0.02],
        penche: 122,
        jambe: { pied: [0.09, 0, -0.82], talon: 58, genou: [0, -0.4, 1] },
      },
      { aller: 1, retour: 1.3 },
    ),
  },
  plancheAraignee: {
    azimut: 48,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 0.8,
      pause: 0.12,
      pose: {
        ...enPlanche(0.6),
        jambe: cote > 0 ? GENOU_AU_COUDE : JAMBE_EN_PLANCHE,
        jambeDroite: cote > 0 ? JAMBE_EN_PLANCHE : GENOU_AU_COUDE,
      },
    })),
  },
  genouxAuxBarres: {
    azimut: 60,
    decor: PARALLELES,
    cles: entre(
      enAppui(JAMBES_PENDANTES),
      enAppui({ cuisse: [0.05, 0.3, 1], tibia: [0, -1, 0.05] }, { penche: -12, dos: 14 }),
      { enHaut: 0.3 },
    ),
  },
  equerre: {
    azimut: 60,
    decor: PARALLELES,
    cles: [
      {
        duree: 1,
        pose: enAppui({ cuisse: [0.05, 0.04, 1], tibia: [0, 0.03, 1] }, { penche: -8, dos: 8 }),
      },
    ],
  },
  flexionUnCote: {
    porte: 'mains',
    azimut: 28,
    ancre: [1.0, 0.12, 0],
    ancreUnique: true,
    cles: entre(
      debout({ flanc: -30, bras: COTE_CHARGE, brasDroit: MAIN_A_LA_TEMPE }),
      debout({ flanc: 12, bras: COTE_CHARGE, brasDroit: MAIN_A_LA_TEMPE }),
      { aller: 1.3, retour: 1.6 },
    ),
  },
  flexionLateraleBarre: {
    porte: 'dos',
    azimut: 12,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 1.3,
      pause: 0.2,
      pose: debout({ flanc: cote * 28, bras: BARRE_SUR_LE_DOS }),
    })),
  },
  rotationAssiseBarre: {
    porte: 'dos',
    azimut: 25,
    decor: [TABOURET],
    cles: ([1, -1] as const).map((cote) => ({
      duree: 1.2,
      pause: 0.2,
      pose: assis({ torsion: cote * 44, bras: BARRE_SUR_LE_DOS }),
    })),
  },
  rouleauBarre: {
    porte: 'mains',
    azimut: 64,
    cles: ([0, 1] as const).map((loin) => ({
      duree: 1.7,
      pause: 0.25,
      pose: {
        bassin: loin ? [0, 0.34, 0.3] : [0, 0.47, 0.02],
        penche: loin ? 78 : 56,
        dos: loin ? 4 : 18,
        tete: -8,
        bras: { main: [0.24, 0.205, loin ? 1.3 : 0.6], coude: [1, 0.2, 0] },
        jambe: loin
          ? { cuisse: [0.02, -0.66, -0.75], tibia: [0, 0.02, -1], genou: [0, 0, 1] }
          : { cuisse: [0.02, -1, -0.05], tibia: [0, 0.02, -1], genou: [0, 0, 1] },
      },
    })),
  },
} satisfies Record<string, Geste>;
