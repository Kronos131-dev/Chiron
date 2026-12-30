import { differer } from '../differe';
import { Attache, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BARRE_SUR_LES_CLAVICULES,
  BARRE_SUR_LES_TRAPEZES,
  EPAULE,
  Repetition,
  Sagittal,
  EN_DEGRES,
  equilibrer,
  leGenou,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { TABOURET, allonge, assis, debout, entre, surLeBuste } from './postures';

const LENT_A_LA_DESCENTE = { aller: 1.8, retour: 1.2, enBas: 0.45, enHaut: 0.12 };
export const PIEDS_OUVERTS: Jambe = { pied: [0.2, 0, 0], ouverture: 22, genou: [0.4, 0, 1] };
export const BARRE_SUR_LE_DOS = surLeBuste([0.44, 1.475, -0.15], [0.3, -1, -0.45]);
export const BARRE_DEVANT: Bras = {
  ...surLeBuste([0.4, 1.425, 0.115], [-0.5, -0.6, 0.7], [-1, 0.2, 0]),
  auPoignet: true,
};
export const CONTRE_LA_POITRINE = surLeBuste([0.05, 1.28, 0.2], [0.6, -1, -0.1], [0, 1, 0]);
export const BARRE_AU_DESSUS = surLeBuste([0.5, 1.93, -0.03], [1, 0, -0.4]);
export const BRAS_TENDUS: Bras = { bras: [0.1, 0, 1], avant: [-0.05, 0, 1], paume: [0, 0, 1] };
export const BRAS_PENDANTS: Bras = {
  bras: [0.2, -1, 0],
  avant: [0.02, -1, 0.06],
  prise: [0, 0, 1],
};

const CHARGE_AU_STERNUM: Sagittal = [0.05, 0.2];
export const CHARGE_AU_DESSUS_DE_LA_TETE: Sagittal = [0.69, -0.03];
export const BUSTE_SEUL: Sagittal = [0.12, 0.02];

type Bornes = [haut: number, bas: number];

export interface Accroupi {
  bras: Bras;
  charge: Sagittal;
  aplomb?: number;
  tibia?: Bornes;
  cuisse?: Bornes;
  ecart?: number;
  ouverture?: number;
  regard?: number;
}

export function accroupir({
  bras,
  charge,
  aplomb,
  tibia = [3, 35],
  cuisse = [4, 101],
  ecart = 0.2,
  ouverture = 22,
  regard = 0.45,
}: Accroupi): (part: number) => Pose {
  return (part) => {
    const flexion = surLesPieds({
      tibia: selon(Math.sin((part * Math.PI) / 2), ...tibia),
      cuisse: selon(part, ...cuisse),
      ecart,
      ouverture,
    });
    const pose = equilibrer({ ...flexion, dos: -5, bras }, charge, aplomb);
    return { ...pose, tete: -(pose.penche ?? 0) * regard };
  };
}

export const squat = (accroupi: Accroupi, tempo: Repetition = LENT_A_LA_DESCENTE): Geste['cles'] =>
  repeter(accroupir(accroupi), tempo);

const DOS: Accroupi = { bras: BARRE_SUR_LE_DOS, charge: BARRE_SUR_LES_TRAPEZES };
export const DOS_CHARGE = DOS;
export const GOBELET: Accroupi = {
  bras: CONTRE_LA_POITRINE,
  charge: CHARGE_AU_STERNUM,
  aplomb: 0.12,
  tibia: [3, 37],
  cuisse: [4, 104],
};
export const LE_LONG_DU_CORPS: Accroupi = {
  bras: BRAS_PENDANTS,
  charge: EPAULE,
  aplomb: 0.035,
  ecart: 0.15,
  ouverture: 14,
  cuisse: [4, 96],
};
export const SANS_CHARGE: Accroupi = {
  bras: BRAS_TENDUS,
  charge: BUSTE_SEUL,
  aplomb: 0.05,
};

const POINTE_DU_PIED_ARRIERE = { ecart: 0.11, z: -0.55 };

export const piedArriere = (z: number, talon: number): Jambe => ({
  pied: [POINTE_DU_PIED_ARRIERE.ecart, 0, z],
  talon,
  genou: [0.05, -0.2, 1],
});

export const enFente =
  (bras: Bras, buste: Bornes = [4, 12]) =>
  (part: number): Pose => ({
    bassin: [0, selon(part, 0.8, 0.505), selon(part, -0.05, -0.01)],
    penche: selon(part, ...buste),
    tete: -selon(part, ...buste) * 0.4,
    bras,
    jambe: { pied: [0.12, 0, 0.35], ouverture: 4, genou: [0.08, 0, 1] },
    jambeDroite: piedArriere(POINTE_DU_PIED_ARRIERE.z, selon(part, 42, 54)),
  });

export const PIED_SUR_LE_BANC: Jambe = {
  pied: [0.12, 0.39, -0.74],
  pointe: [0, -0.12, -1],
  genou: [0.04, -0.7, 1],
};

export const enBulgare =
  (bras: Bras, buste: Bornes = [8, 24]) =>
  (part: number): Pose => ({
    bassin: [0, selon(part, 0.86, 0.505), selon(part, 0.03, -0.1)],
    penche: selon(part, ...buste),
    tete: -selon(part, ...buste) * 0.45,
    bras,
    jambe: { pied: [0.11, 0, 0.25], ouverture: 4, genou: [0.08, 0, 1] },
    jambeDroite: PIED_SUR_LE_BANC,
  });

export const BANC_ARRIERE: Decor = { type: 'banc', de: [-0.42, 0.4, -0.82], a: [0.42, 0.4, -0.82] };

export const DESSUS_DE_LA_MARCHE = 0.38;
export const MARCHE: Decor = {
  type: 'caisson',
  lieu: [0, 0.188, 0.42],
  taille: [0.62, 0.376, 0.44],
};

export function monterSurLaMarche(
  bras: Bras,
  arrivee: (part: number) => Jambe,
): (part: number) => Pose {
  return (part) => ({
    bassin: [
      0,
      selon(part, 0.885, 0.95, 1.06, 1.18, 1.265, 1.285),
      selon(part, 0.02, 0.08, 0.16, 0.235, 0.29, 0.31),
    ],
    penche: selon(part, 20, 24, 21, 13, 5, 1),
    tete: selon(part, -8, -10, -8, -4, 0, 0),
    bras,
    jambe: { pied: [0.11, DESSUS_DE_LA_MARCHE, 0.33], ouverture: 6, genou: [0.1, 0.2, 1] },
    jambeDroite: arrivee(part),
  });
}

export const rejoindreLaMarche = (part: number): Jambe => ({
  pied: [
    0.11,
    selon(part, 0, 0.02, 0.16, 0.36, 0.46, DESSUS_DE_LA_MARCHE),
    selon(part, -0.02, -0.02, -0.02, 0.08, 0.24, 0.31),
  ],
  talon: selon(part, 8, 44, 46, 34, 14, 0),
  genou: [0.1, 0, 1],
});

export const MONTEE = { aller: 1.4, retour: 1.7, enBas: 0.3, enHaut: 0.3 };

export const lateralement = (part: number): Pose => ({
  bassin: [selon(part, 0, 0.25), selon(part, 0.79, 0.5), selon(part, 0, -0.17)],
  penche: selon(part, 2, 34),
  dos: -4,
  tete: -selon(part, 0, 15),
  bras: CONTRE_LA_POITRINE,
  jambe: { pied: [0.44, 0, 0], ouverture: 16, genou: [0.45, 0, 1] },
  jambeDroite: { pied: [0.44, 0, 0], ouverture: 12, genou: [0.2, 0, 1] },
});

export const surUneJambe =
  (bras: Bras, charge: Sagittal, aplomb = 0.05) =>
  (part: number): Pose => {
    const { bassin, jambe } = surLesPieds({
      tibia: selon(Math.sin((part * Math.PI) / 2), 3, 38),
      cuisse: selon(part, 4, 106),
      ecart: 0.075,
      ouverture: 6,
    });
    const pose = equilibrer({ bassin, dos: selon(part, -3, 8), bras, jambe }, charge, aplomb);
    const [avant, libre] = [selon(part, 0.45, 0.9, 1), selon(part, -0.9, -0.35, 0.02)];
    return {
      ...pose,
      bassin: [0.045, bassin[1], bassin[2]],
      tete: -(pose.penche ?? 0) * 0.45,
      jambe: { ...jambe, pied: [0.075, 0, 0] },
      jambeDroite: {
        cuisse: [0.02, libre, avant],
        tibia: [0, selon(part, -0.75, -0.3, 0.06), selon(part, 0.65, 1, 1)],
        genou: [0, 1, 0.4],
      },
    };
  };

export const assisSurMachine = (jambe: Jambe): Pose =>
  assis({
    bassin: [0, 0.6, 0],
    penche: -14,
    bras: surLeBuste([0.33, 0.86, 0.02], [0.6, 0, -1], [0, 0, 1]),
    jambe,
  });

export const SIEGE_HAUT: Decor[] = [
  { type: 'banc', de: [0, 0.45, 0.34], a: [0, 0.45, -0.14], largeur: 0.42 },
  { type: 'banc', de: [0, 0.5, -0.17], a: [0, 1.22, -0.35], largeur: 0.36, dossier: true },
];

const siegeCourt = (bord: number): Decor[] => [
  { type: 'banc', de: [0, 0.45, bord], a: [0, 0.45, -0.14], largeur: 0.42 },
  { type: 'banc', de: [0, 0.5, -0.155], a: [0, 1.22, -0.335], largeur: 0.36, dossier: true },
];

// WHY: le rouleau appuie juste au-dessus de la cheville, et son bras tourne autour du genou. C'est
// l'axe de la machine que l'athlète aligne sur le sien avant de commencer.
const rouleauDeTibia = (devant: number): Decor[] => [
  {
    type: 'tige',
    de: { os: 'jambeG', ecart: [0.09, -0.315, devant], tourne: true },
    a: { os: 'jambeD', ecart: [-0.09, -0.315, devant], tourne: true },
    rayon: 0.05,
    matiere: 'cuir',
  },
  {
    type: 'tige',
    de: { os: 'jambeG', ecart: [0.16, 0, 0] },
    a: { os: 'jambeG', ecart: [0.16, -0.315, devant], tourne: true },
    rayon: 0.018,
  },
  {
    type: 'tige',
    de: { os: 'jambeG', ecart: [0.16, -0.315, devant], tourne: true },
    a: { os: 'jambeG', ecart: [0.08, -0.315, devant], tourne: true },
    rayon: 0.014,
    matiere: 'acier',
  },
];
const CALE_CUISSES: Decor = {
  type: 'tige',
  de: [-0.24, 0.79, 0.27],
  a: [0.24, 0.79, 0.27],
  rayon: 0.05,
  matiere: 'cuir',
};

const coussinsDeGenoux = (dehors: number): Decor[] =>
  (['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    const contreLeGenou = (haut: number): Attache => ({
      os: `cuisseBas${cote}`,
      ecart: [signe * dehors, -0.35, haut],
      tourne: true,
    });
    return [
      {
        type: 'tige',
        de: contreLeGenou(-0.08),
        a: contreLeGenou(0.07),
        rayon: 0.042,
        matiere: 'cuir',
      },
      { type: 'tige', de: contreLeGenou(-0.17), a: contreLeGenou(-0.07), rayon: 0.016 },
      { type: 'tige', de: [signe * 0.1, 0.43, 0], a: contreLeGenou(-0.17), rayon: 0.02 },
    ];
  });

const SIEGE_DE_LA_PRESSE: Decor[] = [
  { type: 'banc', de: [0, 0.3, 0.12], a: [0, 0.24, -0.16], largeur: 0.42, dossier: true },
  { type: 'banc', de: [0, 0.28, -0.16], a: [0, 0.88, -0.78], largeur: 0.4 },
  { type: 'plateau', incline: 0 },
];
const PIEDS_A_LA_PRESSE = 0.17;
const PIEDS_SERRES = 0.08;

export const presse = (bassinAuxPieds: number, ecart = PIEDS_A_LA_PRESSE): Pose => ({
  bassin: [0, 0.42, 0],
  penche: -48,
  tete: 10,
  bras: surLeBuste([0.32, 0.88, 0.02], [0.6, 0, -1], [0, 0, 1]),
  jambe: {
    pied: [ecart, 0.3 + bassinAuxPieds * 0.66, 0.02 + bassinAuxPieds * 0.75],
    genou: [ecart * 2, 1, -0.4],
    pointe: [ecart * 1.2, 0.75, -0.66],
  },
});

const presseAssise = (bassinAuxPieds: number): Pose => ({
  bassin: [0, 0.5, 0],
  penche: -22,
  tete: 8,
  bras: surLeBuste([0.32, 0.88, 0.02], [0.6, 0, -1], [0, 0, 1]),
  jambe: {
    pied: [PIEDS_A_LA_PRESSE, 0.62, bassinAuxPieds],
    genou: [0.3, 1, 0.1],
    pointe: [0.15, 1, 0.06],
  },
});

export const BORD_DU_BANC: Sagittal = [0.4, -0.25];
type Assise = Required<Pick<Pose, 'bassin' | 'penche'>>;
const OMOPLATES_SUR_LE_BANC: Sagittal = [0.05, -0.13];

const SUR_LE_PUBIS: Sagittal = [0.0524, 0.203];
const CUISSE_ET_BARRE = 0.19;

// WHY: assise au sol, la hanche est pliée et la cuisse chasse la barre du pubis. Elle roule alors dans
// le pli et n'y revient qu'à l'extension. Sans ce calcul, elle traverse les quadriceps.
function barreAuPliDeHanche({ bassin, penche }: Assise, jambe: Jambe): Sagittal {
  const angle = penche / EN_DEGRES;
  const [haut, devant] = SUR_LE_PUBIS;
  const barre = [
    haut * Math.cos(angle) - devant * Math.sin(angle),
    haut * Math.sin(angle) + devant * Math.cos(angle),
  ];
  const genou = leGenou({ bassin, jambe });
  const cuisse = [genou[1] - bassin[1], genou[2] - bassin[2]];
  const longueur = Math.hypot(...cuisse);
  const dessus = [cuisse[1] / longueur, -cuisse[0] / longueur];
  const ecart = barre[0] * dessus[0] + barre[1] * dessus[1];
  const chasse = Math.max(0, CUISSE_ET_BARRE - ecart);
  return [bassin[1] + barre[0] + chasse * dessus[0], bassin[2] + barre[1] + chasse * dessus[1]];
}

// WHY: au hip thrust, le dos ne glisse pas sur le banc : il pivote sur l'arête, au bas des
// omoplates. La place du bassin se déduit donc de cet appui et de l'angle du buste.
export function pousserLaCharge(part: number): Pose {
  const penche = selon(part, -50, -90);
  const pose = { bassin: [0, 0, 0] as Triplet, penche };
  const [haut, devant] = surLeThorax(pose, OMOPLATES_SUR_LE_BANC);
  const hauteur = BORD_DU_BANC[0] - haut;
  const assise = { bassin: [0, hauteur, BORD_DU_BANC[1] - devant] as Triplet, penche };
  const jambe: Jambe = { pied: [0.17, 0, 0.52], ouverture: 12, genou: [0.3, 1, 0.3] };
  return {
    ...assise,
    tete: selon(part, 20, 34),
    bras: { main: [0.36, ...barreAuPliDeHanche(assise, jambe)], coude: [1, 0.2, -0.6] },
    jambe,
  };
}

export const BANC_DES_OMOPLATES: Decor = {
  type: 'banc',
  de: [-0.5, 0.36, -0.42],
  a: [0.5, 0.36, -0.42],
  largeur: 0.34,
};

export const CALE_POUR_LES_POINTES: Decor = {
  type: 'caisson',
  lieu: [0, 0.05, 0.2],
  taille: [0.52, 0.1, 0.24],
};
const POINTES_SUR_LA_CALE: Jambe = { pied: [0.12, 0.11, -0.02], ouverture: 6, genou: [0.1, 0, 1] };

export const surLaCale = (bras: Bras, reste: Partial<Pose> = {}): ((part: number) => Pose) => {
  return (part) =>
    debout({
      bassin: [0, selon(part, 0.975, 1.03, 1.075, 1.11), selon(part, 0, 0.03, 0.05, 0.065)],
      penche: 2,
      bras,
      jambe: { ...POINTES_SUR_LA_CALE, talon: selon(part, -14, 6, 24, 42) },
      ...reste,
    });
};
export const MOLLETS = { aller: 0.9, retour: 1.5, enHaut: 0.5, enBas: 0.35 };

export const CALE_ASSISE: Decor = {
  type: 'caisson',
  lieu: [0, 0.04, 0.56],
  taille: [0.5, 0.08, 0.2],
};
export const talonsLibres = (part: number): Jambe => ({
  pied: [0.13, 0.09, 0.36],
  talon: selon(part, -14, 36),
  genou: [0.1, 1, 0.5],
});

const pont = (part: number): Pose =>
  allonge({
    bassin: [0, selon(part, 0.125, 0.335), selon(part, 0, 0.035)],
    penche: selon(part, -88, -115),
    tete: selon(part, 0, 25),
    jambe: { pied: [0.15, 0, 0.42], genou: [0.15, 1, 0.3] },
  });

const FEMUR = 0.414;
export const chuter = (part: number): Pose => {
  const angle = selon(part, 4, 66);
  const radians = (angle * Math.PI) / 180;
  const lesMainsAmortissent = selon(part, 0, 0, 0, 0.4, 1);
  return {
    bassin: [0, 0.07 + FEMUR * Math.cos(radians), FEMUR * Math.sin(radians)],
    penche: angle,
    bras: surLeBuste(
      [
        0.16 + 0.12 * lesMainsAmortissent,
        1.3 - 0.02 * lesMainsAmortissent,
        0.2 + 0.1 * lesMainsAmortissent,
      ],
      [0.8, -1, -0.2],
      [0, 1, 0],
    ),
    jambe: {
      cuisse: [0, -Math.cos(radians), -Math.sin(radians)],
      tibia: [0, 0.02, -1],
      genou: [0, 0, 1],
      pointe: [0, -0.1, -1],
    },
  };
};

const FLEXION: Repetition = { aller: 1.2, retour: 1.9, enBas: 0.15, enHaut: 0.35, paliers: 5 };
const EXTENSION: Repetition = { ...FLEXION, enHaut: 0.45 };
const OUVERTURE: Repetition = { ...FLEXION, aller: 1.1, retour: 1.7 };

const VERS_LE_DEHORS = 0.12;

// WHY: seul le genou tourne. L'angle avance régulièrement, donc la cheville décrit un arc de cercle ;
// deux poses reliées tout droit la feraient couper au plus court.
const tournerLeGenou =
  (de: number, a: number) =>
  (part: number): Pose => {
    const flexion = melanger(de, a, part) / EN_DEGRES;
    const tibia: Triplet = [
      VERS_LE_DEHORS * Math.cos(flexion),
      -Math.sin(flexion),
      Math.cos(flexion),
    ];
    return assisSurMachine({
      cuisse: [VERS_LE_DEHORS, 0.01, 1],
      tibia,
      pointe: [0.06, -tibia[1] * -0.25 + tibia[2] * 0.95, 0.35 * tibia[2] - tibia[1] * 0.97],
    });
  };

const ouvrirLesGenoux = (part: number): Pose => {
  const angle = melanger(6, 41, part) / EN_DEGRES;
  return assisSurMachine({
    cuisse: [Math.sin(angle), 0, Math.cos(angle)],
    tibia: [0.03, -1, 0.05],
  });
};

export const JAMBES = differer({
  squat: () => ({
    porte: 'dos',
    azimut: 58,
    cles: squat({ ...DOS, tibia: [7, 35], cuisse: [-1, 101] }),
  }),
  squatLarge: () => ({
    porte: 'dos',
    azimut: 34,
    cles: squat({ ...DOS, ecart: 0.34, ouverture: 34, cuisse: [4, 96] }),
  }),
  squatSerre: () => ({
    porte: 'dos',
    azimut: 34,
    cles: squat({ ...DOS, ecart: 0.1, ouverture: 6 }),
  }),
  squatAvant: () => ({
    porte: 'clavicules',
    azimut: 52,
    cles: squat({
      bras: BARRE_DEVANT,
      charge: BARRE_SUR_LES_CLAVICULES,
      tibia: [3, 39],
      cuisse: [4, 103],
      regard: 0.7,
    }),
  }),
  squatGobelet: () => ({ porte: 'jointes', azimut: 50, cles: squat(GOBELET) }),
  squatHalteres: () => ({ porte: 'mains', azimut: 55, cles: squat(LE_LONG_DU_CORPS) }),
  squatAuDessus: () => ({
    porte: 'mains',
    azimut: 50,
    cles: squat({
      bras: BARRE_AU_DESSUS,
      charge: CHARGE_AU_DESSUS_DE_LA_TETE,
      tibia: [3, 39],
      cuisse: [4, 103],
      ecart: 0.22,
      regard: 0.7,
    }),
  }),
  squatLibre: () => ({ azimut: 55, cles: squat(SANS_CHARGE) }),
  squatSaute: () => ({
    azimut: 50,
    cles: [
      {
        duree: 0.55,
        pause: 0.06,
        effort: 'excentrique',
        pose: {
          bassin: [0, 0.56, -0.2],
          penche: 40,
          dos: -4,
          tete: -16,
          bras: {
            bras: [0.2, -0.75, -0.85],
            avant: [0.1, -1, -0.35],
            tendue: true,
            pronation: 100,
          },
          jambe: PIEDS_OUVERTS,
        },
      },
      {
        duree: 0.52,
        effort: 'explosif',
        par: [
          {
            part: 0.55,
            pose: {
              bassin: [0, 0.99, 0],
              penche: 6,
              tete: -4,
              bras: { bras: [0.2, 0.3, 1], avant: [0.05, 0.8, 0.8], paume: [0, 1, 0.4] },
              jambe: { ...PIEDS_OUVERTS, talon: 44 },
            },
          },
        ],
        pose: {
          bassin: [0, 1.26, 0.02],
          tete: -8,
          bras: { bras: [0.2, 1, 0.35], avant: [0.05, 1, 0.15], paume: [0, 1, 0] },
          jambe: { pied: [0.17, 0.27, -0.02], ouverture: 10, talon: 62, genou: [0.2, 0, 1] },
        },
      },
      {
        duree: 0.55,
        effort: 'passage',
        par: [
          {
            part: 0.55,
            pose: {
              bassin: [0, 0.97, 0],
              penche: 6,
              bras: { bras: [0.25, 0.1, 1], avant: [0.05, 0.3, 1], paume: [0, 0.4, 1] },
              jambe: { ...PIEDS_OUVERTS, talon: 40 },
            },
          },
        ],
        pose: {
          bassin: [0, 0.68, -0.14],
          penche: 28,
          tete: -12,
          bras: { bras: [0.25, -0.7, 0.7], avant: [0.02, -0.2, 1], paume: [0, -0.2, 1] },
          jambe: PIEDS_OUVERTS,
        },
      },
      {
        duree: 0.6,
        pause: 0.35,
        effort: 'passage',
        pose: debout({ jambe: PIEDS_OUVERTS, bassin: [0, 0.895, 0] }),
      },
    ],
  }),
  pistolet: () => ({
    azimut: 62,
    cles: repeter(surUneJambe(BRAS_TENDUS, BUSTE_SEUL), LENT_A_LA_DESCENTE),
  }),
  chaise: () => ({
    azimut: 60,
    decor: [{ type: 'caisson', lieu: [0, 0.9, -0.21], taille: [1.1, 1.8, 0.08] }],
    cles: [
      {
        duree: 1,
        pose: {
          bassin: [0, 0.5, 0],
          bras: { bras: [0.1, -1, 0.25], avant: [0, -0.5, 1], paume: [0, -0.2, 1] },
          jambe: { pied: [0.15, 0, 0.4], genou: [0.15, 0.3, 1] },
        },
      },
    ],
  }),
  fente: () => ({
    porte: 'mains',
    azimut: 62,
    cles: repeter(enFente(BRAS_PENDANTS), LENT_A_LA_DESCENTE),
  }),
  fenteBarre: () => ({
    porte: 'dos',
    azimut: 62,
    cles: repeter(enFente(BARRE_SUR_LE_DOS), LENT_A_LA_DESCENTE),
  }),
  fenteGobelet: () => ({
    porte: 'jointes',
    azimut: 62,
    cles: repeter(enFente(CONTRE_LA_POITRINE), LENT_A_LA_DESCENTE),
  }),
  fenteBulgare: () => ({
    porte: 'mains',
    azimut: 64,
    decor: [BANC_ARRIERE],
    cles: repeter(enBulgare(BRAS_PENDANTS), LENT_A_LA_DESCENTE),
  }),
  fenteBulgareBarre: () => ({
    porte: 'dos',
    azimut: 64,
    decor: [BANC_ARRIERE],
    cles: repeter(enBulgare(BARRE_SUR_LE_DOS), LENT_A_LA_DESCENTE),
  }),
  fenteLaterale: () => ({
    porte: 'jointes',
    azimut: 18,
    cles: repeter(lateralement, LENT_A_LA_DESCENTE),
  }),
  monteeSurCaisse: () => ({
    porte: 'mains',
    azimut: 64,
    decor: [MARCHE],
    cles: repeter(monterSurLaMarche(BRAS_PENDANTS, rejoindreLaMarche), MONTEE),
  }),
  monteeSurCaisseBarre: () => ({
    porte: 'dos',
    azimut: 64,
    decor: [MARCHE],
    cles: repeter(monterSurLaMarche(BARRE_SUR_LE_DOS, rejoindreLaMarche), MONTEE),
  }),
  presseACuisses: () => ({
    azimut: 72,
    decor: SIEGE_DE_LA_PRESSE,
    cles: entre(presse(0.86), presse(0.44), LENT_A_LA_DESCENTE),
  }),
  presseSerree: () => ({
    azimut: 50,
    decor: SIEGE_DE_LA_PRESSE,
    cles: entre(presse(0.86, PIEDS_SERRES), presse(0.44, PIEDS_SERRES), LENT_A_LA_DESCENTE),
  }),
  presseHorizontale: () => ({
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.4, 0.16], a: [0, 0.38, -0.16], largeur: 0.42, dossier: true },
      { type: 'banc', de: [0, 0.42, -0.18], a: [0, 1.14, -0.5], largeur: 0.4 },
      { type: 'plateau', incline: 0 },
    ],
    cles: entre(presseAssise(0.87), presseAssise(0.46), LENT_A_LA_DESCENTE),
  }),
  extensionJambes: () => ({
    azimut: 62,
    decor: [...siegeCourt(0.27), ...rouleauDeTibia(0.1)],
    cles: repeter(tournerLeGenou(104, 4), EXTENSION),
  }),
  legCurlAssis: () => ({
    azimut: 62,
    decor: [...siegeCourt(0.23), ...rouleauDeTibia(-0.145), CALE_CUISSES],
    cles: repeter(tournerLeGenou(6, 114), FLEXION),
  }),
  legCurlAllonge: () => ({
    azimut: 70,
    decor: [
      { type: 'banc', de: [0, 0.482, -0.3], a: [0, 0.482, 0.5], largeur: 0.38 },
      ...rouleauDeTibia(-0.13),
    ],
    cles: repeter((part) => {
      const flexion = melanger(4, 120, part) / EN_DEGRES;
      return {
        bassin: [0, 0.67, 0],
        penche: 90,
        tete: -20,
        bras: { main: [0.24, 0.44, 0.6], coude: [1, 0.2, -0.3], prise: [0, 0, 1] },
        jambe: {
          cuisse: [0.05, -0.03, -1],
          tibia: [0.05 * Math.cos(flexion), Math.sin(flexion), -Math.cos(flexion)],
          genou: [0, -1, 0],
          pointe: [0, -Math.cos(flexion) + 0.3 * Math.sin(flexion), -Math.sin(flexion) - 0.3],
        },
      };
    }, FLEXION),
  }),
  abducteurs: () => ({
    azimut: 25,
    decor: [...siegeCourt(0.27), ...coussinsDeGenoux(0.115)],
    cles: repeter(ouvrirLesGenoux, OUVERTURE),
  }),
  adducteurs: () => ({
    azimut: 25,
    decor: [...siegeCourt(0.27), ...coussinsDeGenoux(-0.11)],
    cles: repeter((part) => ouvrirLesGenoux(1 - part), OUVERTURE),
  }),
  molletsDebout: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [CALE_POUR_LES_POINTES],
    cles: repeter(surLaCale(BRAS_PENDANTS), MOLLETS),
  }),
  molletsBarre: () => ({
    porte: 'dos',
    azimut: 66,
    decor: [CALE_POUR_LES_POINTES],
    cles: repeter(surLaCale(BARRE_SUR_LE_DOS), MOLLETS),
  }),
  molletsGuide: () => ({
    porte: 'dos',
    azimut: 66,
    decor: [CALE_POUR_LES_POINTES],
    cles: repeter(
      (part) =>
        surLaCale(BARRE_SUR_LE_DOS, {
          bassin: [0, selon(part, 0.975, 1.03, 1.075, 1.11), 0.035],
        })(part),
      MOLLETS,
    ),
  }),
  molletsAssis: () => ({
    azimut: 62,
    porte: 'mains',
    decor: [TABOURET, CALE_ASSISE],
    cles: repeter(
      (part) =>
        assis({
          penche: 6,
          bras: { main: [0.2, selon(part, 0.665, 0.745), 0.33], coude: [1, 0, -0.6] },
          jambe: talonsLibres(part),
        }),
      MOLLETS,
    ),
  }),
  hipThrust: () => ({
    porte: 'mains',
    azimut: 72,
    decor: [BANC_DES_OMOPLATES],
    cles: repeter(pousserLaCharge, { aller: 1.1, retour: 1.6, enHaut: 0.7, enBas: 0.2 }),
  }),
  pontFessier: () => ({
    azimut: 70,
    cles: repeter(pont, { aller: 1, retour: 1.5, enHaut: 0.7, enBas: 0.2 }),
  }),
  curlNordique: () => ({
    azimut: 72,
    decor: [{ type: 'boudin', membre: 'chevilles', devant: -0.1 }],
    cles: repeter(chuter, { aller: 2.6, retour: 1.4, enHaut: 0.1, enBas: 0.3 }),
  }),
});
