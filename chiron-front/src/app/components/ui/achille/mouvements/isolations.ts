import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { surLeFlanc } from './abdos';
import { EN_DEGRES, Repetition, jalonner, melanger, repeter, selon } from './appuis';
import { INCLINE, dessiner, installer } from './bancs';
import { enPendule, jambeLibre } from './cuisses';
import { HAUSSER, TIRER, hausser, surLeVentre } from './dos';
import { enMarchant } from './elans';
import { ASSIS_AU_SOL } from './epaules';

import {
  BARRE_SUR_LE_DOS,
  CALE_ASSISE,
  CALE_POUR_LES_POINTES,
  MOLLETS,
  chuter,
  surLaCale,
  talonsLibres,
} from './jambes';
import {
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  avantBrasPendant,
  balancier,
  brasPendants,
  melangerLesAxes,
  tirerVers,
  paumeAuSol,
} from './membres';
import {
  LE_LONG,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  appuiHorizontal,
  assis,
  bancVentral,
  chaise,
  debout,
  jambeVers,
  mur,
  surLeBuste,
  surLesOrteils,
} from './postures';
import { MAINS_LE_LONG_DU_CORPS, aGenoux, auSol } from './tronc';
import { bandeAutourDes } from './variantes';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const PIEDS_DE_PRES = ['jambeG', 'jambeD', 'orteilsG', 'orteilsD'];
const TETE_DE_PRES = ['tete', 'cou', 'thorax', 'avantHautG', 'avantHautD'];

const ISOLER: Repetition = {
  aller: 1.1,
  retour: 1.7,
  enHaut: 0.45,
  enBas: 0.2,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
const FREINER: Repetition = {
  aller: 2.4,
  retour: 1.4,
  enHaut: 0.2,
  enBas: 0.3,
  effortAller: 'excentrique',
  effortRetour: 'concentrique',
};

const tenir = (pose: Pose, duree = 3): Cle => ({ pose, duree: 1, pause: duree, effort: 'tenue' });

const BRAS_CROISES = surLeBuste([-0.1, 1.3, 0.19], [1, -0.5, 0.2], [0.6, 0.5, 0.3]);
const MAINS_HAUTES: Bras = { ...MAIN_SUR_LA_HANCHE };

const PATIN: Decor = {
  type: 'caisson',
  lieu: { os: 'piedD', ecart: [0, -0.082, 0.05] },
  taille: [0.13, 0.016, 0.3],
  matiere: 'caoutchouc',
};
const glisserDeCote: Chemin = (part) => ({
  ...aGenoux(melanger(-6, -44, part)),
  penche: melanger(82, 78, part),
  dos: -4,
  tete: -16,
  bras: { main: [0.21, 0.045, 0.39], coude: [0.6, 0, -1], paume: [0, 0, 1] },
  jambeDroite: {
    pied: [melanger(0.62, 0.86, part), 0.012, melanger(-0.02, -0.12, part)],
    genou: [0.2, 1, 0.3],
  },
});

const SOUTENU_D_UNE_MAIN: Bras = {
  main: [0.44, 0.905, 0.06],
  coude: [0.7, -0.3, -1],
  paume: [0, 0, 1],
};

const INCLINE_DOS_A_LA_POULIE = installer(INCLINE, { pont: 2, omoplates: 0 });
const poulieInclinee: Chemin = (part) => ({
  ...INCLINE_DOS_A_LA_POULIE,
  haussement: melanger(6, -4, part),
  bras: {
    main: balancier(INCLINE_DOS_A_LA_POULIE, 0.19, melanger(178, 68, part)),
    coude: [0.8, -0.3, -0.6],
    prise: PRONATION,
  },
});

const BANC_VENTRAL = [bancVentral([0, 0.82, -0.2], 50)];

const BALLON = 0.29;
const EPAULES_AU_SOL = { y: 0.115, z: -0.52 };
const TRONC = 0.53;
const surLesEpaules = (degres: number): Appui => {
  const angle = degres / EN_DEGRES;
  return {
    bassin: [
      0,
      EPAULES_AU_SOL.y + TRONC * Math.sin(angle),
      EPAULES_AU_SOL.z + TRONC * Math.cos(angle),
    ],
    penche: -90 - degres,
    tete: degres * 0.9,
    jambe: {},
  };
};

// WHY: un ballon qui roule sans glisser avance deux fois moins vite que le talon posé dessus. Le pied
// finit donc derrière son sommet, et le bassin doit monter pour que le corps reste une droite.
const ramenerLeBallon: Chemin = (part) => {
  const appui = surLesEpaules(melanger(21, 40, part));
  const talon = melanger(0.76, 0.42, part);
  const ballon = 0.74 + (talon - 0.76) / 2;
  const haut = BALLON + Math.sqrt((BALLON + 0.055) ** 2 - (talon - ballon) ** 2);
  return {
    ...appui,
    bras: MAINS_LE_LONG_DU_CORPS,
    jambe: jambeVers(appui.bassin, [haut, talon], { pointe: [0, 1, melanger(0.35, 0.9, part)] }),
    objet: [0, BALLON, ballon],
    vol: 1,
  };
};

const AU_SOL_SUR_LE_VENTRE: Appui & { bras: Bras } = {
  bassin: [0, 0.135, 0],
  penche: 90,
  dos: -4,
  tete: -4,
  bras: { bras: [0.75, -0.08, 0.7], avant: [-1, 0, 0.32], paume: [-1, 0, 0.2] },
  jambe: {},
};
const plierSurLeVentre: Chemin = (part) => ({
  ...AU_SOL_SUR_LE_VENTRE,
  jambe: {
    cuisse: [0.05, -0.05, -1],
    tibia: melangerLesAxes([0, 0.02, -1], [0, 1, 0.12], part),
    genou: [0, -1, 0],
    pointe: melangerLesAxes([0, -0.6, -1], [0, 0.35, -1], part),
  },
});

const tomberEnAvant: Chemin = (part) => ({
  ...chuter(part),
  bras: surLeBuste([0.26, 1.3, 0.24], [0.5, -1, -0.1], undefined),
});
const SUR_LES_MAINS: Pose = {
  ...chuter(1),
  ...aGenouxPenche(80),
  bras: { main: [0.27, 0.045, 0.66], coude: [0.7, 0.2, -1], paume: [0, 0, 1] },
};
function aGenouxPenche(degres: number): Appui {
  const { bassin, jambe } = aGenoux(degres);
  return { bassin, jambe, penche: degres, tete: -14 };
}

const talonQuiGlisse: Chemin = (part) => {
  const { bassin } = auSol();
  return auSol({
    jambe: jambeVers(bassin, [0.085, melanger(0.8, 0.38, part)], {
      ecart: 0.12,
      pointe: melangerLesAxes([0, 1, 0.25], [0, 0.35, 1], part),
    }),
    jambeDroite: jambeVers(bassin, [0.085, 0.8], { ecart: 0.12, pointe: [0, 1, 0.25] }),
  });
};

const APPUYE_SUR_L_ASSISE: Bras = {
  main: [0.27, 0.5, -0.12],
  coude: [0.5, 0.3, -1],
  paume: [0, 0, 1],
};
const ramenerLesPieds: Chemin = (part) =>
  assis({
    penche: -6,
    bras: APPUYE_SUR_L_ASSISE,
    jambe: {
      cuisse: [0.1, 0.03, 1],
      tibia: melangerLesAxes([0.02, -0.18, 1], [0.02, -1, -0.12], part),
      pointe: melangerLesAxes([0.05, 0.7, 0.8], [0.05, -0.1, 1], part),
      genou: [0, 1, 0.2],
    },
  });

const DOSSIER_DU_DOS: Decor[] = [
  { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.16], largeur: 0.4 },
  { type: 'caisson', lieu: [0, 0.62, -0.22], taille: [0.36, 0.3, 0.07], matiere: 'cuir' },
  {
    type: 'tige',
    de: { os: 'thorax', ecart: [-0.2, 0.13, -0.17], tourne: true },
    a: { os: 'thorax', ecart: [0.2, 0.13, -0.17], tourne: true },
    rayon: 0.055,
    matiere: 'cuir',
  },
  { type: 'caisson', lieu: [0, 0.03, 0.46], taille: [0.6, 0.06, 0.34] },
];

const bandeAuPied = (os: string, ancre: Triplet): Decor => ({
  type: 'tige',
  de: { os, ecart: [0, 0.0, 0] },
  a: ancre,
  rayon: 0.011,
  matiere: 'caoutchouc',
});
const jambesAllongees = (part: number, versant = 0): Jambe => ({
  cuisse: [0.06, -0.015, 1],
  tibia: [0.02, -0.05, 1],
  pointe: melangerLesAxes([0.03, 0.55, 0.9], [0.03, 1, -0.12], part),
  genou: [0, 1, 0],
  versant,
});
const MAINS_DERRIERE: Bras = {
  main: [0.26, 0.045, -0.2],
  coude: [0.6, 0.2, -1],
  ...paumeAuSol([0.2, -1]),
};
const assisAuSol = (jambe: Jambe, reste: Partial<Pose> = {}): Pose => ({
  ...ASSIS_AU_SOL,
  penche: -12,
  tete: 14,
  bras: MAINS_DERRIERE,
  jambe,
  ...reste,
});

const SE_TENIR = 1.12;
const MAINS_A_LA_BARRE: Bras = {
  main: [0.22, SE_TENIR + 0.03, 0.46],
  coude: [0.6, -1, -0.3],
  prise: PRONATION,
};
const RAMBARDE = appuiHorizontal(SE_TENIR, 0.46);
const RAMBARDE_AU_DELA_DE_LA_CALE = appuiHorizontal(SE_TENIR, 0.43);

const mollets = (bras: Bras, reste: (part: number) => Partial<Pose> = () => ({})): Chemin => {
  const enPlace = surLaCale(bras);
  return (part) => ({ ...enPlace(part), ...reste(part) });
};
const genouxFlechis: Chemin = (part) => {
  const { bassin, ...pose } = surLaCale({
    ...MAINS_A_LA_BARRE,
    main: [0.22, SE_TENIR + 0.03, 0.43],
  })(part);
  return { ...pose, bassin: [0, bassin[1] - 0.05, bassin[2] - 0.035], penche: 5 };
};

const APPUI_DES_MAINS = 0.66;
const APPUI_DE_L_ANE: Decor = {
  type: 'banc',
  de: [-0.42, APPUI_DES_MAINS - 0.045, 0.5],
  a: [0.42, APPUI_DES_MAINS - 0.045, 0.5],
};
const commeUnAne: Chemin = (part) => {
  const { bassin, jambe } = surLaCale(LE_LONG)(part);
  return {
    bassin: [0, bassin[1], bassin[2] - 0.05],
    penche: melanger(82, 90, part),
    dos: -3,
    tete: -18,
    bras: { main: [0.21, APPUI_DES_MAINS, 0.5], coude: [0.5, 0, -1], paume: [0, 0, 1] },
    jambe,
  };
};

const POIGNEE_AU_SOL = 0.1;
const HALTERE_SOUS_LES_PIEDS: Decor[] = [
  {
    type: 'tige',
    de: [-0.27, POIGNEE_AU_SOL, 0.13],
    a: [0.27, POIGNEE_AU_SOL, 0.13],
    rayon: 0.016,
  },
  ...[-1, 1].map(
    (cote): Decor => ({
      type: 'tige',
      de: [cote * 0.24, POIGNEE_AU_SOL, 0.13],
      a: [cote * 0.33, POIGNEE_AU_SOL, 0.13],
      rayon: 0.1,
      matiere: 'fonte',
    }),
  ),
];

const JAMBE_TENDUE = 0.8275;
const hausseSurLesPointes = (talon: number): Appui => {
  const { cheville, jambe } = surLesOrteils(0.12, talon, { ecart: 0.12 });
  return {
    bassin: [0, cheville.y + JAMBE_TENDUE, cheville.z],
    jambe: { ...jambe, ouverture: 6, genou: [0, 0, 1] },
  };
};
const depuisLeSol =
  (bras: Bras, reste: Partial<Pose> = {}): Chemin =>
  (part) => ({
    ...hausseSurLesPointes(40 * part),
    penche: 1,
    bras,
    ...reste,
  });

const PIEDS_DANS_LE_VIDE: Decor[] = [
  { type: 'banc', de: [0, 0.6, -0.36], a: [0, 0.6, 0.2], largeur: 0.44 },
];
const releverLesPointes: Chemin = (part) =>
  assis({
    bassin: [0, 0.725, -0.05],
    penche: -4,
    tete: 14,
    bras: { ...APPUYE_SUR_L_ASSISE, main: [0.27, 0.71, -0.14] },
    jambe: {
      cuisse: [0.01, 0.0, 1],
      tibia: [-0.09, -1, 0.02],
      pointe: melangerLesAxes([0, -0.8, 0.8], [0, 0.42, 1], part),
      genou: [0, 0, 1],
    },
  });

const TALON_DEPUIS_LA_CHEVILLE = { haut: 0.0889, devant: 0.048 };
const JAMBE = 0.8255;

// WHY: talons au sol, le pied pivote autour du talon et non des orteils. La cheville recule et monte à
// peine, et tout le corps recule avec elle : c'est le mur, ou l'équilibre, qui le retient.
const surLesTalons = (
  leve: number,
  { talon = [0, 0] as [number, number], penteDesJambes = 0 } = {},
): Pick<Pose, 'bassin' | 'jambe'> => {
  const [angle, pente] = [leve / EN_DEGRES, penteDesJambes / EN_DEGRES];
  const { haut, devant } = TALON_DEPUIS_LA_CHEVILLE;
  const cheville = {
    y: talon[0] + haut * Math.cos(angle) + devant * Math.sin(angle),
    z: talon[1] + devant * Math.cos(angle) - haut * Math.sin(angle),
  };
  const axe: Triplet = [0.03, -Math.cos(pente), Math.sin(pente)];
  return {
    bassin: [0, cheville.y + JAMBE * Math.cos(pente), cheville.z - JAMBE * Math.sin(pente)],
    jambe: {
      cuisse: axe,
      tibia: axe,
      genou: [0, 0, 1],
      pointe: [0.08, Math.sin(angle), Math.cos(angle)],
    },
  };
};
const PENTE_CONTRE_LE_MUR = 19;
const auMur: Chemin = (part) => ({
  ...surLesTalons(melanger(0, 34, part), { penteDesJambes: PENTE_CONTRE_LE_MUR }),
  penche: -1,
  tete: 12,
  bras: { bras: [0.18, -1, -0.02], avant: [0.05, -1, 0.05], paume: [0, -1, 0.2] },
});
const talonsSurLaCale: Chemin = (part) => ({
  ...surLesTalons(melanger(-24, 26, part), { talon: [0.1, -0.02] }),
  penche: melanger(5, 1, part),
  bras: BARRE_SUR_LE_DOS,
});

const basculerSurLesPieds = (): Cle[] => {
  const pointes = { ...depuisLeSol(BARRE_SUR_LE_DOS)(1), penche: 3 };
  const talons: Pose = { ...surLesTalons(24), penche: 7, bras: BARRE_SUR_LE_DOS };
  return [
    { pose: talons, duree: 1.2, pause: 0.25, effort: 'excentrique' },
    { pose: pointes, duree: 1.2, pause: 0.45, effort: 'concentrique' },
  ];
};

const descendreSurUnPied = (): Cle[] => {
  const bras: Bras = { ...MAINS_A_LA_BARRE, main: [0.22, SE_TENIR + 0.03, 0.43] };
  const aDeux = surLaCale(bras);
  const LIBRE: Jambe = { cuisse: [0.03, -1, 0.12], tibia: [0, -0.6, -0.9], genou: [0, 0, 1] };
  const aUn = (part: number): Pose => {
    const { bassin, jambe, ...pose } = aDeux(part);
    return { ...pose, bassin: [0.045, bassin[1], bassin[2]], jambe, jambeDroite: LIBRE };
  };
  return [
    { pose: aDeux(0), duree: 0.7, pause: 0.2, effort: 'passage' },
    { pose: aDeux(1), duree: 1, pause: 0.25, effort: 'concentrique' },
    { pose: aUn(1), duree: 0.6, pause: 0.15, effort: 'passage' },
    {
      pose: aUn(0),
      duree: 3.6,
      pause: 0.3,
      effort: 'excentrique',
      par: jalonner((part) => aUn(1 - part)),
    },
  ];
};

const surUneFesse = (part: number): Pose => ({
  ...assis({
    penche: 6,
    bras: {
      main: [0.18, selon(part, 0.665, 0.745), 0.33],
      coude: [1, 0, -0.6],
      prise: POUCES_DEVANT,
    },
    brasDroit: MAIN_LIBRE_ASSISE,
    jambe: talonsLibres(part),
  }),
  jambeDroite: { pied: [0.2, 0, 0.36], ouverture: 10, genou: [0.3, 1, 0.5] },
});
const MAIN_LIBRE_ASSISE: Bras = {
  main: [0.2, 0.6, 0.23],
  coude: [1, 0, -0.6],
  paume: [0, -0.4, 1],
};

const SUR_LA_CHAISE: Partial<Pose> = {
  bassin: [0, 0.518, 0],
  penche: -2,
  bras: { ...MAIN_LIBRE_ASSISE },
};
const etendreUnGenou = (tibia: Triplet, pointe: Triplet): Pose =>
  assis({
    ...SUR_LA_CHAISE,
    jambe: { cuisse: [0.08, 0, 1], tibia, pointe, genou: [0, 1, 0.3] },
    jambeDroite: { pied: [0.13, 0, 0.42], genou: [0.1, 1, 0.3] },
  });

const FRONT: Bras = surLeBuste([0.05, 1.61, 0.18], [1, -0.7, 0.6]);
const NUQUE: Bras = surLeBuste([0.06, 1.59, -0.15], [1, 0.1, -0.1]);
const pousserLaTete = (bras: Bras, reste: Partial<Pose>): Pose =>
  assis({ bras, jambe: assis().jambe, ...reste });
const MAIN_CONTRE_LE_FRONT: Bras = { ...FRONT, paume: [-0.75, 0.65, 0] };
const MAIN_CONTRE_LA_NUQUE: Bras = { ...NUQUE, paume: [-0.75, 0.65, 0] };
const MAIN_CONTRE_LA_TEMPE: Bras = {
  ...surLeBuste([0.125, 1.7, 0.03], [1, -0.35, 0.2]),
  paume: [0, 1, -0.15],
};
const MAIN_SUR_LA_CUISSE: Bras = {
  main: [0.2, 0.62, 0.26],
  coude: [1, 0, -0.6],
  paume: [0, -0.4, 1],
};

const disqueSurLaTete = (ecart: Triplet, versLExterieur: Triplet): Decor => ({
  type: 'tige',
  de: { os: 'tete', ecart, tourne: true },
  a: {
    os: 'tete',
    ecart: ecart.map((axe, rang) => axe + versLExterieur[rang]) as Triplet,
    tourne: true,
  },
  rayon: 0.125,
  matiere: 'fonte',
});

const TETE_DANS_LE_VIDE = 0.5;
const nuqueSurLeVentre: Chemin = (part) => ({
  bassin: [0, 0.6, -0.2],
  penche: 90,
  tete: melanger(38, -22, part),
  bras: {
    main: [0.13, melanger(0.63, 0.78, part), melanger(0.58, 0.55, part)],
    coude: [1, -0.4, 0.1],
    paume: [-0.4, 0.2, 1],
  },
  jambe: { cuisse: [0.05, -0.04, -1], tibia: [0, -0.02, -1], genou: [0, -1, 0] },
});
const nuqueSurLeDos: Chemin = (part) => ({
  bassin: [0, 0.6, 0.22],
  penche: -90,
  dos: -4,
  tete: melanger(-26, 32, part),
  bras: {
    main: [0.13, melanger(0.66, 0.84, part), melanger(-0.56, -0.5, part)],
    coude: [1, 0.2, 0.2],
    paume: [-0.4, 0.2, -1],
  },
  jambe: { pied: [0.24, 0, 0.52], ouverture: 14, genou: [0.3, 1, 0.5] },
});
const BANC_COURT_VENTRAL: Decor = {
  type: 'banc',
  de: [0, 0.4, -0.95],
  a: [0, 0.4, TETE_DANS_LE_VIDE - 0.33],
};
const BANC_COURT_DORSAL: Decor = {
  type: 'banc',
  de: [0, 0.4, -TETE_DANS_LE_VIDE + 0.32],
  a: [0, 0.4, 0.42],
};

const leverLaNuque: Chemin = (part) => ({
  bassin: [0, 0.135, -0.3],
  penche: 74,
  dos: -26,
  tete: melanger(34, -2, part),
  bras: { bras: [0.12, -1, 0.12], avant: [-0.12, -0.02, 1], paume: [0, 0, 1] },
  jambe: { cuisse: [0.05, -0.05, -1], tibia: [0, 0, -1], genou: [0, -1, 0] },
});

const buste = { bassin: [0, 0.15, 0] as Triplet, penche: 88, dos: -8, tete: -2 };
const leverLesBras =
  (ouverture: number): Chemin =>
  (part) => {
    const angle = ouverture / EN_DEGRES;
    const axe = (haut: number): Triplet => [Math.sin(angle), haut, Math.cos(angle)];
    return {
      ...buste,
      omoplates: melanger(-4, 14, part),
      haussement: -4 * part,
      bras: {
        bras: axe(melanger(-0.14, 0.2, part)),
        avant: axe(melanger(-0.1, 0.24, part)),
        paume: axe(melanger(0, 0.2, part)),
        coude: [0, -1, 0],
      },
      jambe: { cuisse: [0.07, -0.06, -1], tibia: [0, 0, -1], genou: [0, -1, 0] },
    };
  };
const enYPuisEnT = (): Cle[] =>
  [38, 88].flatMap((ouverture) => {
    const chemin = leverLesBras(ouverture);
    return [
      { pose: chemin(0), duree: 1.3, pause: 0.15, effort: 'excentrique' as const },
      { pose: chemin(1), duree: 1, pause: 0.6, effort: 'concentrique' as const },
    ];
  });

const POIDS_DU_HARNAIS = 0.52;
const HARNAIS: Decor[] = [
  ...[-0.06, 0.06].map(
    (cote): Decor => ({
      type: 'tige',
      de: { os: 'tete', ecart: [cote * 1.5, 0.1, 0.06], tourne: true },
      a: { os: 'tete', ecart: [0, -POIDS_DU_HARNAIS + 0.12, 0.12] },
      rayon: 0.008,
      matiere: 'toile',
    }),
  ),
  {
    type: 'tige',
    de: { os: 'tete', ecart: [-0.02, -POIDS_DU_HARNAIS, 0.12] },
    a: { os: 'tete', ecart: [0.02, -POIDS_DU_HARNAIS, 0.12] },
    rayon: 0.12,
    matiere: 'fonte',
  },
];
const harnacher: Chemin = (part) =>
  assis({
    penche: 52,
    dos: 6,
    tete: melanger(36, -22, part),
    bras: { main: [0.24, 0.6, 0.36], coude: [1, 0.3, -0.4], paume: [0.1, -0.5, 1] },
    jambe: { pied: [0.34, 0, 0.36], ouverture: 26, genou: [0.7, 1, 0.5] },
  });

const { roulis: ROULIS_DU_FLANC = 0 } = surLeFlanc();

const COQUILLE_FERMEE: Jambe = {
  cuisse: [0, -0.72, 0.72],
  tibia: [0, -0.7, -0.72],
  pointe: [0, -0.72, 0.7],
  avecLeBassin: true,
};
const TETE_SUR_LE_BRAS_AU_SOL: Bras = {
  bras: [0.2, 1, 0.12],
  avant: [0.1, 0.5, 0.9],
  avecLeBuste: true,
  paume: [0.1, 0.5, 0.9],
};
const coquillage: Chemin = (part) => ({
  bassin: [0, 0.16, 0],
  roulis: 90,
  flanc: -17,
  oreille: 10,
  bras: { main: [-0.34, 0.05, 0.3], coude: [0.3, 0.6, 0.6], paume: [-1, 0, 0.3] },
  brasDroit: TETE_SUR_LE_BRAS_AU_SOL,
  jambe: {
    cuisse: melangerLesAxes([0, -0.72, 0.72], [0.62, -0.7, 0.46], part),
    tibia: melangerLesAxes([0, -0.7, -0.72], [-0.7, -0.62, -0.42], part),
    genou: [0.2, 0, 1],
    pointe: melangerLesAxes([0, -0.72, 0.7], [0.3, -0.72, 0.62], part),
    avecLeBassin: true,
  },
  jambeDroite: COQUILLE_FERMEE,
});

const AVANT_BRAS_SUR_LE_BANC: Bras = {
  bras: [0.06, -1, 0.16],
  avant: [-0.12, -0.02, 1],
  paume: [0, 0, 1],
};
const BANC_DES_COUDES: Decor = { type: 'banc', de: [-0.45, 0.55, 0.62], a: [0.45, 0.55, 0.62] };
const kickbackAuBanc: Chemin = (part) => ({
  bassin: [0.03, 0.83, -0.08],
  penche: 82,
  dos: -3,
  tete: -14,
  bras: AVANT_BRAS_SUR_LE_BANC,
  jambe: { pied: [0.09, 0, -0.06], genou: [0.1, 0, 1] },
  jambeDroite: enPendule(selon(part, -38, 20, 82), selon(part, 74, 54, 4)),
});

const BALLON_DU_VENTRE = 0.26;
const surLeBallon: Chemin = (part) => ({
  bassin: [0, melanger(0.605, 0.62, part), -0.04],
  penche: melanger(91, 97, part),
  dos: melanger(2, -6, part),
  tete: -14,
  bras: { main: [0.23, 0.045, 0.52], coude: [0.7, 0, -1], paume: [0, 0, 1] },
  jambe: {
    cuisse: [0.05, melanger(-0.42, 0.04, part), -1],
    tibia: [0, melanger(-0.5, 0.06, part), -1],
    pointe: melangerLesAxes([0, -1, 0.25], [0, -0.05, -1], part),
    genou: [0, -1, 0.3],
  },
});

const COUSSIN_DU_KICKBACK: Decor[] = [
  { type: 'banc', de: [0, 0.4, -0.16], a: [0, 0.4, 0.22], largeur: 0.4 },
  { type: 'banc', de: [0, 0.66, 0.2], a: [0, 0.75, 0.62], largeur: 0.34 },
  {
    type: 'caisson',
    lieu: { os: 'piedG', ecart: [0, -0.1, 0.05], tourne: true },
    taille: [0.3, 0.03, 0.34],
  },
];
const repousserLePlateau: Chemin = (part) => ({
  bassin: [0, 0.875, -0.03],
  penche: 76,
  dos: -2,
  tete: -14,
  bras: { main: [0.24, 0.62, 0.56], coude: [1, 0.1, -0.5], prise: POUCES_EN_HAUT },
  jambe: enPendule(selon(part, -58, 0, 66), selon(part, 92, 76, 14)),
  jambeDroite: {
    cuisse: [0.03, -1, 0.05],
    tibia: [0, 0.03, -1],
    pointe: [0, -0.1, -1],
    genou: [0, 0, 1],
  },
});

const leverEnArriere: Chemin = (part) =>
  debout({
    bassin: [0.03, 0.905, 0],
    penche: selon(part, 3, 13),
    tete: -4,
    bras: MAINS_A_LA_BARRE,
    jambe: { pied: [0.08, 0, 0.01], genou: [0.1, 0, 1] },
    jambeDroite: enPendule(selon(part, -6, 34), selon(part, 32, 26, 8)),
  });

export const ISOLATIONS = differer({
  marcheEnMonstre: () => ({
    azimut: 34,
    continu: true,
    decor: [...bandeAutourDes('genoux'), ...bandeAutourDes('chevilles')],
    cles: enMarchant({
      duree: 0.75,
      sol: (jambe) => ({
        ...jambe,
        pied: [0.24, jambe.pied![1] * 0.8, jambe.pied![2] * 0.75],
        talon: (jambe.talon ?? 0) * 0.4,
        genou: [0.3, 0, 1],
      }),
      reste: (cote, enDouble) => ({
        bassin: [enDouble ? 0 : cote * 0.05, 0.8, -0.08],
        penche: 24,
        dos: -4,
        tete: -10,
        torsion: 0,
        bras: MAINS_HAUTES,
      }),
    }),
  }),
  glissementAdducteurs: () => ({
    azimut: 24,
    decor: [PATIN],
    cles: repeter(glisserDeCote, FREINER),
  }),
  leverDeJambeDeCote: () => ({
    azimut: 12,
    decor: chaise(0.46, 0.26, 'arriere'),
    cles: repeter(
      (part) => ({
        ...jambeLibre(melangerLesAxes([-0.24, -1, 0.2], [0.74, -1, 0.02], part)),
        bras: SOUTENU_D_UNE_MAIN,
        brasDroit: MAIN_SUR_LA_HANCHE,
      }),
      { aller: 1, retour: 1.2, enHaut: 0.1, enBas: 0.05 },
    ),
  }),
  pulloverPoulieIncline: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: [0, 2.25, -1.25],
    decor: dessiner(INCLINE),
    cles: repeter(poulieInclinee, ISOLER),
  }),
  rowingInclineCoudesLarges: () => ({
    porte: 'mains',
    azimut: 40,
    decor: BANC_VENTRAL,
    cles: repeter(
      tirerVers({
        tronc: surLeVentre,
        depart: (pose) => brasPendants(pose, 0.3),
        arrivee: avantBrasPendant([1, -0.3, -0.05]),
        prise: PRONATION,
        coudes: [1, 0.2, -0.2],
      }),
      TIRER,
    ),
  }),
  serrerLesOmoplates: () => ({
    porte: 'mains',
    azimut: 142,
    decor: BANC_VENTRAL,
    cles: repeter(
      (part) => {
        const appui = { ...surLeVentre(), omoplates: melanger(-14, 18, part) };
        return {
          ...appui,
          bras: {
            main: brasPendants(appui, 0.27),
            coude: [0.6, 0.2, -1] as Triplet,
            prise: POUCES_DEVANT,
          },
        };
      },
      { ...HAUSSER, enHaut: 1 },
    ),
  }),
  elevationEnPlancheLaterale: () => ({
    porte: 'mains',
    azimut: 8,
    cles: repeter(
      (part) => ({
        ...surLeFlanc(),
        bras: {
          ...replierSurLeFlanc(part),
          prise: melangerLesAxes(PRONATION, [0, 0, 1], part),
          coude: [0, 0, -1],
        },
      }),
      ISOLER,
    ),
  }),
  coquillage: () => ({
    azimut: 46,
    decor: bandeAutourDes('genoux'),
    cles: repeter(coquillage, { ...ISOLER, enHaut: 0.7 }),
  }),
  kickbackPoulieAuBanc: () => ({
    porte: 'cheville',
    azimut: 72,
    ancre: [0, 0.12, 1.15],
    decor: [BANC_DES_COUDES],
    cles: repeter(kickbackAuBanc, ISOLER),
  }),
  equilibreSurBallon: () => ({
    azimut: 72,
    decor: [{ type: 'boule', lieu: [0, BALLON_DU_VENTRE, 0], rayon: BALLON_DU_VENTRE }],
    cles: repeter(surLeBallon, { ...ISOLER, enHaut: 1.4 }),
  }),
  kickbackMachine: () => ({
    azimut: 72,
    decor: COUSSIN_DU_KICKBACK,
    cles: repeter(repousserLePlateau, ISOLER),
  }),
  leverDeJambeArriere: () => ({
    azimut: 72,
    decor: RAMBARDE,
    cles: repeter(leverEnArriere, ISOLER),
  }),
  legCurlBallon: () => ({
    azimut: 72,
    decor: [{ type: 'boule', lieu: { os: 'objet' }, rayon: BALLON }],
    cles: repeter(ramenerLeBallon, ISOLER),
  }),
  legCurlAuSol: () => ({
    porte: 'chevilles',
    azimut: 70,
    ancre: [0.09, 0.12, -1.65],
    cles: repeter(plierSurLeVentre, ISOLER),
  }),
  legCurlHaltere: () => ({
    azimut: 70,
    decor: [
      { type: 'banc', de: [0, 0.5, -0.36], a: [0, 0.5, 0.76], largeur: 0.38 },
      ...haltereEntreLesPieds(),
    ],
    cles: repeter(
      (part) => ({
        bassin: [0, 0.67, 0],
        penche: 90,
        tete: -20,
        bras: { main: [0.24, 0.44, 0.62], coude: [1, 0.2, -0.3], prise: [0, 0, 1] },
        jambe: {
          cuisse: [-0.03, -0.03, -1],
          tibia: melangerLesAxes([-0.03, 0.02, -1], [-0.03, 1, -0.18], part),
          pointe: melangerLesAxes([0, -1, -0.12], [0, 0.18, -1], part),
          genou: [0, -1, 0],
        },
      }),
      ISOLER,
    ),
  }),
  nordiqueExcentrique: () => ({
    azimut: 72,
    decor: [{ type: 'boudin', membre: 'chevilles', devant: -0.1 }],
    cles: [
      {
        pose: tomberEnAvant(0),
        duree: 1.5,
        pause: 0.4,
        effort: 'passage',
        par: [{ part: 0.35, pose: { ...tomberEnAvant(0.75), bras: SUR_LES_MAINS.bras } }],
      },
      {
        pose: tomberEnAvant(1),
        duree: 4,
        effort: 'excentrique',
        par: jalonner(tomberEnAvant),
      },
      { pose: SUR_LES_MAINS, duree: 0.6, pause: 0.35, effort: 'passage' },
    ],
  }),
  glissementDuTalon: () => ({
    azimut: 70,
    cles: repeter(talonQuiGlisse, ISOLER),
  }),
  legCurlAssisElastique: () => ({
    porte: 'chevilles',
    azimut: 62,
    ancre: [0.1, 0.16, 1.75],
    decor: [TABOURET],
    cles: repeter(ramenerLesPieds, ISOLER),
  }),
  extensionLombaireMachine: () => ({
    azimut: 72,
    decor: DOSSIER_DU_DOS,
    cles: repeter(
      (part) =>
        assis({
          penche: melanger(42, -14, part),
          dos: melanger(10, -2, part),
          tete: melanger(-6, 4, part),
          bras: BRAS_CROISES,
          jambe: { pied: [0.16, 0.06, 0.42], genou: [0.15, 1, 0.4] },
        }),
      ISOLER,
    ),
  }),
  eversionDeCheville: () => ({
    azimut: 24,
    cadre: PIEDS_DE_PRES,
    decor: [bandeAuPied('orteilsG', [-0.62, 0.12, 0.92])],
    cles: repeter(
      (part) => ({
        ...assisAuSol({ ...jambesAllongees(0.55, melanger(-14, 26, part)) }),
        jambeDroite: { pied: [0.3, 0, 0.42], genou: [0.4, 1, 0.3] },
      }),
      { ...ISOLER, enHaut: 1 },
    ),
  }),
  tibialElastique: () => ({
    azimut: 52,
    cadre: PIEDS_DE_PRES,
    decor: ['orteilsG', 'orteilsD'].map((os, rang) =>
      bandeAuPied(os, [rang ? -0.08 : 0.08, 0.14, 1.75]),
    ),
    cles: repeter((part) => assisAuSol(jambesAllongees(part)), {
      ...ISOLER,
      retour: 4,
    }),
  }),
  molletsGenouxFlechis: () => ({
    azimut: 66,
    decor: [CALE_POUR_LES_POINTES, ...RAMBARDE_AU_DELA_DE_LA_CALE],
    cles: repeter(genouxFlechis, MOLLETS),
  }),
  molletsPenche: () => ({
    azimut: 70,
    decor: [CALE_POUR_LES_POINTES, APPUI_DE_L_ANE],
    cles: repeter(commeUnAne, MOLLETS),
  }),
  molletsPencheMachine: () => ({
    azimut: 70,
    decor: [
      CALE_POUR_LES_POINTES,
      APPUI_DE_L_ANE,
      {
        type: 'tige',
        de: { os: 'bassin', ecart: [-0.24, 0.04, -0.135], tourne: true },
        a: { os: 'bassin', ecart: [0.24, 0.04, -0.135], tourne: true },
        rayon: 0.06,
        matiere: 'cuir',
      },
    ],
    cles: repeter(commeUnAne, MOLLETS),
  }),
  molletsSurHaltere: () => ({
    azimut: 60,
    decor: [...HALTERE_SOUS_LES_PIEDS, ...RAMBARDE_AU_DELA_DE_LA_CALE],
    cles: repeter(mollets({ ...MAINS_A_LA_BARRE, main: [0.22, SE_TENIR + 0.03, 0.43] }), MOLLETS),
  }),
  molletsElastique: () => ({
    porte: 'mains',
    azimut: 40,
    sousLesPieds: true,
    cles: repeter(
      depuisLeSol(surLeBuste([0.27, 1.52, 0.08], [0.6, -1, 0.1], [-1, 0, 0]), {}),
      MOLLETS,
    ),
  }),
  molletsAssisUneJambe: () => ({
    porte: 'mains',
    azimut: 58,
    decor: [TABOURET, CALE_ASSISE],
    cles: repeter(surUneFesse, MOLLETS),
  }),
  tibialHaltere: () => ({
    azimut: 58,
    decor: [...PIEDS_DANS_LE_VIDE, ...haltereEntreLesPieds()],
    cles: repeter(releverLesPointes, ISOLER),
  }),
  molletsExcentriques: () => ({
    azimut: 66,
    decor: [CALE_POUR_LES_POINTES, ...RAMBARDE_AU_DELA_DE_LA_CALE],
    cles: descendreSurUnPied(),
  }),
  molletsBascule: () => ({
    porte: 'dos',
    azimut: 68,
    cles: basculerSurLesPieds(),
  }),
  pointesLeveesBarre: () => ({
    porte: 'dos',
    azimut: 68,
    decor: [{ type: 'caisson', lieu: [0, 0.05, -0.06], taille: [0.52, 0.1, 0.2] }],
    cles: repeter(talonsSurLaCale, ISOLER),
  }),
  pointesLeveesAuMur: () => ({
    azimut: 66,
    decor: [mur(-0.435)],
    cles: repeter(auMur, { ...ISOLER, enHaut: 0.8 }),
  }),
  extensionDuGenouSurChaise: () => ({
    azimut: 64,
    decor: chaise(0, -0.02),
    cles: [
      {
        pose: etendreUnGenou([0.02, -1, -0.42], [0, -0.55, 1]),
        duree: 1.8,
        pause: 0.4,
        effort: 'excentrique',
      },
      {
        pose: etendreUnGenou([0.02, 0.02, 1], [0, 1, 0.25]),
        duree: 1.8,
        pause: 2,
        effort: 'concentrique',
      },
    ],
  }),
  shrugMachine: () => ({
    azimut: 20,
    decor: [{ type: 'epaulieres' }],
    cles: repeter(hausser(0.27, 0.02, POUCES_DEVANT), HAUSSER),
  }),
  shrugAssis: () => ({
    porte: 'mains',
    azimut: 24,
    decor: [TABOURET],
    cles: repeter((part) => {
      const appui = { ...assis(), penche: 1, haussement: melanger(-5, 17, part) };
      return {
        ...appui,
        bras: { main: brasPendants(appui, 0.31), coude: [0.5, 0, -1], prise: POUCES_DEVANT },
      };
    }, HAUSSER),
  }),
  isometrieNuque: () => ({
    azimut: 62,
    cadre: TETE_DE_PRES,
    decor: [TABOURET],
    cles: [
      tenir(pousserLaTete(MAIN_CONTRE_LE_FRONT, { tete: 5 })),
      tenir(pousserLaTete(MAIN_CONTRE_LA_NUQUE, { tete: -5 })),
    ],
  }),
  isometrieNuqueCotes: () => ({
    azimut: 14,
    cadre: TETE_DE_PRES,
    decor: [TABOURET],
    cles: [1, -1].map((cote) =>
      tenir(
        pousserLaTete(cote > 0 ? MAIN_CONTRE_LA_TEMPE : MAIN_SUR_LA_CUISSE, {
          brasDroit: cote > 0 ? MAIN_SUR_LA_CUISSE : MAIN_CONTRE_LA_TEMPE,
        }),
      ),
    ),
  }),
  extensionNuqueDisque: () => ({
    azimut: 72,
    decor: [BANC_COURT_VENTRAL, disqueSurLaTete([0, 0.12, -0.12], [0, 0.012, -0.045])],
    cles: repeter(nuqueSurLeVentre, ISOLER),
  }),
  flexionNuqueDisque: () => ({
    azimut: 72,
    decor: [BANC_COURT_DORSAL, disqueSurLaTete([0, 0.13, 0.13], [0, 0.012, 0.045])],
    cles: repeter(nuqueSurLeDos, ISOLER),
  }),
  extensionDeNuque: () => ({
    azimut: 72,
    cles: repeter(leverLaNuque, { ...ISOLER, enHaut: 2 }),
  }),
  leveesYPuisT: () => ({
    azimut: 40,
    cles: enYPuisEnT(),
  }),
  harnaisDeNuque: () => ({
    azimut: 66,
    decor: [TABOURET, ...HARNAIS],
    cles: repeter(harnacher, ISOLER),
  }),
});

function replierSurLeFlanc(part: number): Pick<Bras, 'bras' | 'avant'> {
  const pente = (90 - ROULIS_DU_FLANC) / EN_DEGRES;
  const leLong: Triplet = [Math.cos(pente), -Math.sin(pente) + 0.14, 0.12];
  const axe = melangerLesAxes(leLong, [0, 1, 0.02], part);
  return { bras: axe, avant: axe };
}

export function haltereEntreLesPieds(): Decor[] {
  const entre = (haut: number): Triplet => [0, haut, 0.09];
  const lieu = (haut: number) => ({ os: 'chevilles', ecart: entre(haut), tourne: true });
  return [
    { type: 'tige', de: lieu(-0.17), a: lieu(0.0), rayon: 0.015 },
    { type: 'tige', de: lieu(-0.2), a: lieu(-0.115), rayon: 0.055, matiere: 'fonte' },
    { type: 'tige', de: lieu(0.0), a: lieu(0.075), rayon: 0.055, matiere: 'fonte' },
  ];
}
