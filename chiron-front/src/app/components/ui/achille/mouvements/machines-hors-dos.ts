import { differer } from '../differe';
import { Decor, Geste, Lieu } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BRAS_TENDU,
  EN_DEGRES,
  Repetition,
  Sagittal,
  melanger,
  repeter,
  selon,
  surLesPieds,
} from './appuis';
import { Dossier, PLAT, dessiner, installer, selonLeDeveloppe } from './bancs';
import { selonLeDeveloppeAssis } from './leves';
import {
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  brasTendu,
  coudeSous,
  lEpaule,
  melangerLesAxes,
} from './membres';
import { POUSSER } from './poussee';
import { DEVELOPPE_ASSIS, MACHINE_ASSISE } from './releves';
import { TABOURET, assis, jambeVers, poteau, surLeBuste } from './postures';
import { dUnSeulBras, tigeSur } from './variantes';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const COTES = [-1, 1];
const CHEVILLE_AU_DESSUS_DU_SOL = 0.0889;
const FEMUR = 0.4137;
const TIBIA = 0.4118;
const HANCHE_SOUS_LE_BASSIN = 0.0044;

const radians = (degres: number) => degres / EN_DEGRES;
const versLeSol = (degresVersLAvant: number): Triplet => [
  0,
  -Math.cos(radians(degresVersLAvant)),
  Math.sin(radians(degresVersLAvant)),
];

const coussin = (lieu: Lieu, taille: Triplet, incline = 0): Decor => ({
  type: 'caisson',
  lieu,
  taille,
  incline: radians(incline),
  matiere: 'cuir',
});
const barre = (de: Lieu, a: Lieu, rayon = 0.024): Decor => ({
  type: 'tige',
  de,
  a,
  rayon,
  matiere: 'fonte',
});
const poignee = (de: Lieu, a: Lieu): Decor => ({ type: 'tige', de, a, rayon: 0.0165 });
const poigneesDansLesMains = (demi = 0.07): Decor[] =>
  ['mainG', 'mainD'].map((os) => tigeSur(os, [-demi, 0, 0], [demi, 0, 0], 0.0165, 'acier'));
const DEMI_POIGNEE = 0.085;
const poigneesSurPoteaux = ([x, y, z]: Triplet, recul = 0.09): Decor[] =>
  COTES.flatMap((cote) => [
    poignee([cote * x, y - DEMI_POIGNEE, z], [cote * x, y + DEMI_POIGNEE, z]),
    ...[-DEMI_POIGNEE, DEMI_POIGNEE].map((haut) =>
      barre([cote * x, y + haut, z], [cote * x, y + haut, z + recul], 0.014),
    ),
    poteau(cote * x, z + recul, y + DEMI_POIGNEE + 0.03),
  ]);

const MAIN_SUR_LA_CUISSE: Bras = {
  main: [0.18, 0.66, 0.28],
  coude: [1, 0, -0.6],
  paume: [0, -0.5, 0.9],
};

const HANCHES_CALEES: Triplet = [0, 0.95, -0.12];
const CUISSE_CONTRE_LE_COUSSIN = -14;
const GENOU_AU_SOMMET = 114;
const enroulerLeTibia = (flexion: number): Jambe => {
  const tibia = CUISSE_CONTRE_LE_COUSSIN - flexion;
  return {
    cuisse: versLeSol(CUISSE_CONTRE_LE_COUSSIN),
    tibia: versLeSol(tibia),
    pointe: versLeSol(tibia + 84),
    genou: [0, 0, 1],
  };
};
const GENOU_POSE: Jambe = {
  cuisse: versLeSol(-7),
  tibia: [0, -0.02, -1],
  pointe: [0, -0.45, -1],
  genou: [0, 0, 1],
};
const flechirUnGenou: Chemin = (part) => ({
  bassin: HANCHES_CALEES,
  penche: 53,
  dos: -2,
  tete: -18,
  bras: {
    bras: [0.12, -0.92, 0.1],
    avant: [-0.16, 0, 1],
    coude: [0.3, -0.2, -1],
    prise: POUCES_EN_HAUT,
  },
  jambe: enroulerLeTibia(GENOU_AU_SOMMET * part),
  jambeDroite: GENOU_POSE,
});
const ROULEAU_DU_MOLLET = { haut: -0.29, derriere: -0.115 };
const BANC_A_GENOUX: Decor[] = [
  coussin({ os: 'jambeD', ecart: [0, -0.095, -0.15] }, [0.19, 0.07, 0.42]),
  barre(
    { os: 'jambeD', ecart: [0, -0.13, -0.08] },
    { os: 'jambeD', ecart: [0, 0, -0.08], auSol: true },
  ),
  coussin({ os: 'cuisseBasG', ecart: [0, -0.17, 0.13], tourne: true }, [0.17, 0.22, 0.06]),
  coussin({ os: 'cuisseBasD', ecart: [0, -0.17, 0.13], tourne: true }, [0.17, 0.22, 0.06]),
  coussin({ os: 'mains', ecart: [0, -0.085, -0.2] }, [0.62, 0.06, 0.22]),
  barre(
    { os: 'mains', ecart: [0, -0.1, -0.2] },
    { os: 'mains', ecart: [0, 0, -0.2], auSol: true },
    0.032,
  ),
  ...poigneesDansLesMains(),
  tigeSur(
    'jambeG',
    [-0.08, ROULEAU_DU_MOLLET.haut, ROULEAU_DU_MOLLET.derriere],
    [0.13, ROULEAU_DU_MOLLET.haut, ROULEAU_DU_MOLLET.derriere],
    0.05,
    'cuir',
  ),
  tigeSur(
    'jambeG',
    [0.13, 0, 0],
    [0.13, ROULEAU_DU_MOLLET.haut, ROULEAU_DU_MOLLET.derriere],
    0.02,
    'fonte',
  ),
  tigeSur('jambeG', [0.1, 0, 0], [0.19, 0, 0], 0.036, 'acier'),
  barre({ os: 'jambeG', ecart: [0.19, 0, 0] }, { os: 'jambeG', ecart: [0.19, 0, 0], auSol: true }),
];

const POIGNEES_DEVANT: Triplet = [0.27, 1.08, 0.33];
const PIVOT_DEVANT_LES_GENOUX: Sagittal = [0.43, 0.36];
const RAYON_DU_ROULEAU = 0.05;
const auPliDeLaHanche = (x: number): Lieu => ({ os: 'pliDeLaHanche', ecart: [x, 0.012, 0.027] });
const seLeverSousLeRouleau: Chemin = (part) => {
  const penche = selon(part, 26, 14, -7);
  return {
    ...surLesPieds({
      tibia: selon(part, -1, -6, -1),
      cuisse: selon(part, 85, 52, 3),
      ecart: 0.17,
      ouverture: 8,
      z: 0,
    }),
    penche,
    tete: -penche * 0.5,
    bras: { main: POIGNEES_DEVANT, coude: [0.7, -1, -0.2], prise: POUCES_EN_HAUT },
  };
};
const POSTE_DE_POUSSEE_DE_HANCHE: Decor[] = [
  { type: 'banc', de: [0, 0.425, -0.26], a: [0, 0.425, -0.66], largeur: 0.42 },
  {
    type: 'tige',
    de: [-0.28, 0.2, -0.11],
    a: [0.28, 0.2, -0.11],
    rayon: 0.045,
    matiere: 'cuir',
  },
  {
    type: 'tige',
    de: auPliDeLaHanche(-0.27),
    a: auPliDeLaHanche(0.27),
    rayon: RAYON_DU_ROULEAU,
    matiere: 'cuir',
  },
  ...COTES.flatMap((cote): Decor[] => [
    barre(auPliDeLaHanche(cote * 0.27), auPliDeLaHanche(cote * 0.35), 0.018),
    barre([cote * 0.34, ...PIVOT_DEVANT_LES_GENOUX], auPliDeLaHanche(cote * 0.34)),
    barre(
      [cote * 0.32, ...PIVOT_DEVANT_LES_GENOUX],
      [cote * 0.41, ...PIVOT_DEVANT_LES_GENOUX],
      0.045,
    ),
    poteau(cote * 0.39, PIVOT_DEVANT_LES_GENOUX[1], PIVOT_DEVANT_LES_GENOUX[0]),
    barre([cote * 0.28, 0.2, -0.11], [cote * 0.28, 0, -0.11], 0.02),
  ]),
  ...poigneesSurPoteaux(POIGNEES_DEVANT),
];

const POIGNEES_DE_L_ABDUCTION: Triplet = [0.21, 1.14, 0.58];
const GENOU_AU_REPOS = 25;
const CUISSE_AU_REPOS = 20;
const HAUTEUR_DES_PLATEAUX = 0.07;
const ouvrirLesHanches: Chemin = (part) => {
  const angle = radians(melanger(3, 35, part));
  const deFace = Math.cos(radians(CUISSE_AU_REPOS));
  const devant = Math.sin(radians(CUISSE_AU_REPOS));
  return {
    bassin: [
      0,
      HAUTEUR_DES_PLATEAUX +
        CHEVILLE_AU_DESSUS_DU_SOL +
        TIBIA * Math.cos(radians(GENOU_AU_REPOS)) +
        FEMUR * deFace * Math.cos(angle) +
        HANCHE_SOUS_LE_BASSIN,
      0.03,
    ],
    penche: 25,
    tete: -14,
    bras: { main: POIGNEES_DE_L_ABDUCTION, coude: [0.7, -1, 0], prise: POUCES_EN_HAUT },
    jambe: {
      cuisse: [Math.sin(angle) * deFace, -Math.cos(angle) * deFace, devant],
      tibia: versLeSol(-GENOU_AU_REPOS),
      genou: [0, 0, 1],
      pointe: [0.05, 0, 1],
    },
  };
};
const PLATEAUX_ET_COUSSINS: Decor[] = [
  ...(['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    return [
      coussin({ os: `jambe${cote}`, ecart: [signe * 0.1, 0.02, 0] }, [0.06, 0.24, 0.17]),
      {
        type: 'caisson',
        lieu: { os: `pied${cote}`, ecart: [signe * 0.02, -0.105, 0.07] },
        taille: [0.17, 0.03, 0.36],
      },
      barre(
        { os: `jambe${cote}`, ecart: [signe * 0.15, 0.02, 0] },
        { os: `pied${cote}`, ecart: [signe * 0.13, -0.105, 0.07] },
        0.02,
      ),
      barre(
        { os: `jambe${cote}`, ecart: [signe * 0.15, 0.02, 0] },
        { os: `jambe${cote}`, ecart: [signe * 0.11, 0.02, 0] },
        0.02,
      ),
    ];
  }),
  barre([-0.75, 0.025, 0.03], [0.75, 0.025, 0.03], 0.022),
  ...poigneesSurPoteaux(POIGNEES_DE_L_ABDUCTION),
];

const DOS_A_PLAT = installer(PLAT, { pont: 5, omoplates: 4 });
const PIEDS_AU_DESSUS_DES_HANCHES = 0.05;
const ALLONGE_SOUS_LE_PLATEAU: [number, number] = [0.822, 0.611];
const descendreLePlateau: Chemin = (part) => {
  const { bassin } = DOS_A_PLAT;
  return {
    ...DOS_A_PLAT,
    bras: {
      main: [0.31, bassin[1] - 0.07, bassin[2] - 0.02],
      coude: [1, 0.2, 0],
      prise: POUCES_EN_HAUT,
    },
    jambe: jambeVers(
      bassin,
      [
        bassin[1] + melanger(...ALLONGE_SOUS_LE_PLATEAU, part),
        bassin[2] + PIEDS_AU_DESSUS_DES_HANCHES,
      ],
      { ecart: 0.14, genou: [0, -1], pointe: [0.05, 0.02, -1] },
    ),
  };
};
const PRESSE_VERTICALE: Decor[] = [
  ...dessiner(PLAT),
  {
    type: 'caisson',
    lieu: { os: 'chevilles', ecart: [0, CHEVILLE_AU_DESSUS_DU_SOL + 0.02, -0.06] },
    taille: [0.66, 0.035, 0.4],
  },
  ...COTES.flatMap((cote): Decor[] => [
    poteau(cote * 0.42, 0.03, 1.95),
    barre(
      { os: 'chevilles', ecart: [cote * 0.32, CHEVILLE_AU_DESSUS_DU_SOL + 0.02, -0.02] },
      { os: 'chevilles', ecart: [cote * 0.42, CHEVILLE_AU_DESSUS_DU_SOL + 0.02, -0.02] },
      0.04,
    ),
  ]),
  barre([-0.42, 1.95, 0.03], [0.42, 1.95, 0.03], 0.03),
  { type: 'caisson', lieu: [0, 0.6, 0.27], taille: [0.84, 0.44, 0.03], matiere: 'fonte' },
  ...COTES.map((cote) => barre([cote * 0.42, 0.72, 0.03], [cote * 0.4, 0.72, 0.26], 0.022)),
  ...COTES.map((cote) => barre([cote * 0.4, 0.4, 0.26], [cote * 0.4, 0, 0.26], 0.022)),
  ...poigneesDansLesMains(),
  ...['mainG', 'mainD'].map((os) =>
    barre(
      { os, ecart: [0, -0.075, 0] },
      { os, ecart: [os === 'mainG' ? -0.2 : 0.2, -0.075, 0] },
      0.014,
    ),
  ),
];

const TIBIA_AVANCE = 20;
const releverUnePointe: Chemin = (part) => {
  const pointe = radians(melanger(0, 35, part));
  return {
    ...assis({ tete: -4 }),
    bras: { main: [0.25, 0.47, 0], coude: [0.6, 0, -1], prise: POUCES_DEVANT },
    jambe: {
      cuisse: [0.02, Math.sin(radians(TIBIA_AVANCE)), Math.cos(radians(TIBIA_AVANCE))],
      tibia: versLeSol(TIBIA_AVANCE),
      genou: [0, 1, 0.4],
      pointe: [0.04, Math.sin(pointe), Math.cos(pointe)],
    },
    jambeDroite: { pied: [0.15, 0, 0.4], ouverture: 8, genou: [0.1, 1, 0.4] },
  };
};
const POSTE_DU_TIBIAL: Decor[] = [
  TABOURET,
  ...COTES.map((cote) => poignee([cote * 0.25, 0.47, -0.16], [cote * 0.25, 0.47, 0.14])),
  ...COTES.flatMap((cote) =>
    [-0.15, 0.13].map((z) => barre([cote * 0.25, 0.47, z], [cote * 0.13, 0.4, z], 0.014)),
  ),
  {
    type: 'caisson',
    lieu: { os: 'piedG', ecart: [0.01, -0.103, 0.07], tourne: true },
    taille: [0.13, 0.024, 0.32],
  },
  tigeSur('piedG', [-0.07, -0.026, 0.15], [0.09, -0.026, 0.15], 0.034, 'cuir'),
  tigeSur('piedG', [0.09, -0.026, 0.15], [0.09, -0.1, 0.17], 0.014, 'fonte'),
  tigeSur('piedG', [0.09, 0, 0], [0.09, -0.1, 0.17], 0.018, 'fonte'),
  tigeSur('piedG', [0.07, 0, 0], [0.15, 0, 0], 0.03, 'acier'),
  barre(
    { os: 'piedG', ecart: [0.13, 0, 0] },
    { os: 'piedG', ecart: [0.13, 0, 0], auSol: true },
    0.026,
  ),
  tigeSur('piedG', [0.09, -0.1, 0.24], [0.17, -0.1, 0.24], 0.014, 'acier'),
  tigeSur('piedG', [0.12, -0.1, 0.24], [0.15, -0.1, 0.24], 0.085, 'fonte'),
];

interface Levier {
  pose: Appui;
  axe: Sagittal;
  depart: Sagittal;
  vers: number;
  ecarts: [number, number];
  avantBras: Triplet;
  prise?: Triplet;
  leveLesEpaules?: boolean;
  allonge?: number;
}

const autourDeLAxe = ([y0, z0]: Sagittal, de: Triplet, a: Triplet, part: number): Triplet => {
  const angle = ([, y, z]: Triplet) => Math.atan2(y - y0, z - z0);
  const rayon = ([, y, z]: Triplet) => Math.hypot(y - y0, z - z0);
  const tour = angle(a) - angle(de);
  const court = tour - 2 * Math.PI * Math.round(tour / (2 * Math.PI));
  const [tourne, long] = [angle(de) + court * part, melanger(rayon(de), rayon(a), part)];
  return [melanger(de[0], a[0], part), y0 + long * Math.sin(tourne), z0 + long * Math.cos(tourne)];
};

const pousserLeLevier = ({
  pose,
  axe,
  depart: [haut, devant],
  vers,
  ecarts,
  avantBras,
  prise = PRONATION,
  leveLesEpaules = false,
  allonge = 0,
}: Levier): Chemin => {
  const tenue = (part: number): Appui => ({
    ...pose,
    omoplates: leveLesEpaules ? melanger(6, 0, part) : melanger(9, 1, part),
    haussement: leveLesEpaules ? selon(part, 0, 2, 10) : 0,
  });
  const [, y, z] = lEpaule(tenue(0));
  const [monte, avance] = [Math.cos(radians(vers)), Math.sin(radians(vers))];
  const epaule = lEpaule(tenue(1), monte);
  const large = ecarts[1] - epaule[0];
  const long = Math.sqrt(BRAS_TENDU ** 2 - large ** 2);
  const portee = BRAS_TENDU + allonge;
  const arrivee = brasTendu(epaule, [large, monte * long, avance * long], portee);
  return (part) => {
    const appui = tenue(part);
    const main = autourDeLAxe(axe, [ecarts[0], y + haut, z + devant], arrivee, part);
    const dessous = coudeSous(main, lEpaule(appui, melanger(-0.8, monte, part)), avantBras);
    const dehors: Triplet = leveLesEpaules ? [1, -0.2, 0.4] : [1, -0.6, 0];
    return {
      ...appui,
      bras: {
        main,
        coude: melangerLesAxes(dessous, dehors, leveLesEpaules ? part ** 2 : part),
        prise,
      },
    };
  };
};

const DEBOUT_DEVERROUILLE: Appui = {
  ...surLesPieds({ tibia: 5, cuisse: 5, ecart: 0.17, ouverture: 8, z: -0.03 }),
  penche: 0,
  dos: -2,
  tete: -4,
};
const PIVOT_DU_VIKING: Sagittal = [1.38, 2.8];
const pousserLeViking = pousserLeLevier({
  pose: DEBOUT_DEVERROUILLE,
  axe: PIVOT_DU_VIKING,
  depart: [0.09, 0.14],
  vers: 21,
  ecarts: [0.31, 0.29],
  avantBras: [0, 1, 0.05],
  prise: POUCES_DEVANT,
  leveLesEpaules: true,
});

const VIDE_SOUS_LE_DOSSIER = 0.12;
const dossierIncline = (penche: number): Dossier => ({
  penche,
  pied: [
    0,
    0.42 + VIDE_SOUS_LE_DOSSIER * Math.cos(radians(penche)),
    -0.13 - VIDE_SOUS_LE_DOSSIER * Math.sin(radians(penche)),
  ],
  longueur: 0.76,
});
const DOSSIER_DROIT = dossierIncline(10);
const DOSSIER_DES_EPAULES = dossierIncline(15);
const DOSSIER_INCLINE = dossierIncline(25);
const DOSSIER_TRES_INCLINE = dossierIncline(27);

const pousserLesPectoraux = (): Geste => {
  const axe: Sagittal = [2.02, 0.2];
  return {
    porte: 'mains',
    pivot: [0.58, ...axe],
    leviers: { forme: 'sagittal', colonne: -0.62 },
    azimut: 58,
    decor: dessiner(DOSSIER_DROIT),
    cles: repeter(
      pousserLeLevier({
        pose: installer(DOSSIER_DROIT, { pont: 8 }),
        axe,
        depart: [-0.165, 0.2],
        vers: 104,
        ecarts: [0.42, 0.3],
        avantBras: [0, 0.05, 1],
      }),
      POUSSER,
    ),
    pourLaStatue: selonLeDeveloppe(MACHINE_ASSISE, DOSSIER_DROIT, POUSSER),
  };
};
const pousserAuDessus = (): Geste => {
  const axe: Sagittal = [1.33, -0.68];
  const pivot: Triplet = [0.6, ...axe];
  return {
    porte: 'mains',
    pivot,
    leviers: { forme: 'sagittal', colonne: -0.68 },
    azimut: 38,
    decor: dessiner(DOSSIER_DES_EPAULES),
    cles: repeter(
      pousserLeLevier({
        pose: installer(DOSSIER_DES_EPAULES, { pont: 8 }),
        axe,
        depart: [0.12, 0.1],
        vers: 4,
        ecarts: [0.39, 0.33],
        avantBras: [0, 1, -0.04],
        leveLesEpaules: true,
      }),
      POUSSER,
    ),
    pourLaStatue: selonLeDeveloppeAssis(DEVELOPPE_ASSIS, pivot, POUSSER),
  };
};

const PIVOT_DERRIERE: [number, number] = [0.66, -1.39];
const BASSIN_DEPUIS_LE_PIVOT: [number, number] = [-0.148, 1.207];
const COURSE_DU_LEVIER = 16;
const descendreAvecLeLevier: Chemin = (part) => {
  const angle = radians(COURSE_DU_LEVIER * (1 - part));
  const [haut, devant] = BASSIN_DEPUIS_LE_PIVOT;
  return {
    bassin: [
      0,
      PIVOT_DERRIERE[0] + haut * Math.cos(angle) + devant * Math.sin(angle),
      PIVOT_DERRIERE[1] + devant * Math.cos(angle) - haut * Math.sin(angle),
    ],
    penche: -COURSE_DU_LEVIER * (1 - part),
    tete: melanger(8, 0, part),
    bras: { ...surLeBuste([0.27, 1.5, 0.1], [0.6, -1, 0.2]), pronation: 90 },
    jambe: {
      pied: [0.21, 0.14, 0.33],
      ouverture: 12,
      talon: -15,
      genou: [0.35, 0.6, 1],
    },
  };
};
const LEVIERS_DU_V_SQUAT: Decor[] = [
  { type: 'chariot' },
  { type: 'plateau', incline: 0 },
  ...COTES.flatMap((cote): Decor[] => [
    barre(
      [cote * 0.36, ...PIVOT_DERRIERE],
      { os: 'bassin', ecart: [cote * 0.28, 0.2, -0.24], tourne: true },
      0.028,
    ),
    poteau(cote * 0.36, PIVOT_DERRIERE[1], PIVOT_DERRIERE[0]),
    barre([cote * 0.3, 0.02, PIVOT_DERRIERE[1]], [cote * 0.3, 0.02, 0.5], 0.022),
  ]),
  barre([-0.4, ...PIVOT_DERRIERE], [0.4, ...PIVOT_DERRIERE], 0.045),
];

const BARRES_DE_DIPS: Triplet = [0.29, 1.2, 0];
const BRAS = 0.254;
const AVANT_BRAS = 0.3375;
const plongerAssiste: Chemin = (part) => {
  const penche = melanger(23, 6, part);
  const pose = {
    bassin: [0, 0, 0] as Triplet,
    penche,
    haussement: melanger(4, -8, part),
    omoplates: melanger(8, -2, part),
  };
  const [, epauleY, epauleZ] = lEpaule(pose);
  const bras = radians(melanger(90, 4, part));
  return {
    ...pose,
    bassin: [
      0,
      BARRES_DE_DIPS[1] + AVANT_BRAS + BRAS * Math.cos(bras) - epauleY,
      BARRES_DE_DIPS[2] + BRAS * Math.sin(bras) - epauleZ,
    ],
    tete: -penche * 0.5,
    bras: { main: BARRES_DE_DIPS, coude: [0.12, 0.25, -1], prise: POUCES_DEVANT },
    jambe: {
      cuisse: [0.02, -1, 0],
      tibia: [0, -0.02, -1],
      pointe: [0, -0.55, -1],
      genou: [0, 0, 1],
    },
  };
};
const COLONNE_DES_DIPS = 0.66;
const DIPS_ASSISTES: Decor[] = [
  coussin({ os: 'jambeG', ecart: [-0.103, -0.095, -0.1] }, [0.42, 0.07, 0.4]),
  ...COTES.flatMap((cote): Decor[] => [
    poignee(
      [cote * BARRES_DE_DIPS[0], BARRES_DE_DIPS[1], -0.13],
      [cote * BARRES_DE_DIPS[0], BARRES_DE_DIPS[1], COLONNE_DES_DIPS],
    ),
    poteau(cote * BARRES_DE_DIPS[0], COLONNE_DES_DIPS, 1.24),
    barre(
      { os: 'jambeG', ecart: [-0.103 + cote * 0.16, -0.13, 0] },
      [cote * 0.16, 0.42, COLONNE_DES_DIPS],
      0.02,
    ),
  ]),
  barre(
    [-BARRES_DE_DIPS[0], 0.42, COLONNE_DES_DIPS],
    [BARRES_DE_DIPS[0], 0.42, COLONNE_DES_DIPS],
    0.03,
  ),
];

const LENT_AU_RETOUR: Repetition = { aller: 1.2, retour: 2, enHaut: 0.4, enBas: 0.25 };
const DESCENDRE_FREINE: Repetition = { aller: 1.8, retour: 1.2, enBas: 0.35, enHaut: 0.3 };

export const MACHINES_HORS_DOS = differer({
  legCurlAGenoux: () => ({
    azimut: 68,
    decor: BANC_A_GENOUX,
    cles: repeter(flechirUnGenou, LENT_AU_RETOUR),
  }),
  hipThrustDebout: () => ({
    azimut: 64,
    decor: POSTE_DE_POUSSEE_DE_HANCHE,
    cles: repeter(seLeverSousLeRouleau, LENT_AU_RETOUR),
  }),
  abductionMachineDebout: () => ({
    azimut: 28,
    decor: PLATEAUX_ET_COUSSINS,
    cles: repeter(ouvrirLesHanches, LENT_AU_RETOUR),
  }),
  presseVerticale: () => ({
    azimut: 112,
    decor: PRESSE_VERTICALE,
    cles: repeter(descendreLePlateau, DESCENDRE_FREINE),
  }),
  releveDesPointesMachine: () => ({
    azimut: 60,
    decor: POSTE_DU_TIBIAL,
    cles: repeter(releverUnePointe, { ...LENT_AU_RETOUR, enHaut: 0.6 }),
  }),
  vikingPress: () => ({
    porte: 'mains',
    azimut: 52,
    pivot: [0.33, ...PIVOT_DU_VIKING],
    leviers: { forme: 'sagittal' },
    cles: repeter(pousserLeViking, POUSSER),
  }),
  developpeMachineUnBras: () => dUnSeulBras(pousserLesPectoraux(), MAIN_SUR_LA_CUISSE),
  developpeAssisMachineUnBras: () => dUnSeulBras(pousserAuDessus(), MAIN_SUR_LA_CUISSE),
  squatEnV: () => ({
    azimut: 66,
    decor: LEVIERS_DU_V_SQUAT,
    cles: repeter(descendreAvecLeLevier, DESCENDRE_FREINE),
  }),
  dipsAssistes: () => ({
    azimut: 62,
    decor: DIPS_ASSISTES,
    cles: repeter(plongerAssiste, POUSSER),
  }),
  developpeIsoLateralLarge: () => {
    const axe: Sagittal = [0.35, 0.4];
    return {
      porte: 'mains',
      pivot: [0.58, ...axe],
      leviers: { forme: 'sagittal' },
      azimut: 56,
      decor: dessiner(DOSSIER_INCLINE),
      cles: repeter(
        pousserLeLevier({
          pose: installer(DOSSIER_INCLINE, { pont: 8 }),
          axe,
          depart: [-0.14, 0.23],
          vers: 88,
          ecarts: [0.5, 0.27],
          avantBras: [0, 0.3, 1],
          allonge: 0.012,
        }),
        POUSSER,
      ),
    };
  },
  developpeMachineTresIncline: () => {
    const axe: Sagittal = [1.35, -0.95];
    return {
      porte: 'mains',
      pivot: [0.57, ...axe],
      leviers: { forme: 'sagittal', colonne: -0.95 },
      azimut: 56,
      decor: dessiner(DOSSIER_TRES_INCLINE),
      cles: repeter(
        pousserLeLevier({
          pose: installer(DOSSIER_TRES_INCLINE, { pont: 8 }),
          axe,
          depart: [0.03, 0.19],
          vers: 24,
          ecarts: [0.38, 0.28],
          avantBras: [0, 1, 0.2],
          leveLesEpaules: true,
        }),
        POUSSER,
      ),
    };
  },
});
