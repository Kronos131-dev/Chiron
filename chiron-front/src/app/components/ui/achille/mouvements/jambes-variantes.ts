import { differer } from '../differe';
import { Cle, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  EN_DEGRES,
  Repetition,
  enCharniere,
  jalonner,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import {
  CHARNIERES,
  CONVENTIONNEL,
  EN_DESCENDANT_D_ABORD,
  SOULEVER,
  auFilDesJambes,
  sInclinerAvec,
  soulever,
  surLeBancALombaires,
  surUnPied,
} from './charnieres';
import {
  CUISSES,
  FENTE,
  LENT_A_LA_DESCENTE,
  PONT,
  TENIR_LE_PONT,
  leverLeGenou,
  marcherEnFente,
  pont,
  reculer,
  surChariot,
} from './cuisses';
import { ISOLATIONS } from './isolations';
import {
  BANC_ARRIERE,
  BANC_DES_OMOPLATES,
  BARRE_DEVANT,
  MAINS_SUR_L_HALTERE_AUX_HANCHES,
  BARRE_SUR_LE_DOS,
  BRAS_PENDANTS,
  BRAS_TENDUS,
  CONTRE_LA_POITRINE,
  DOS_CHARGE,
  GOBELET,
  JAMBES,
  MARCHE,
  MONTEE,
  SANS_CHARGE,
  accroupir,
  enBulgare,
  enFente,
  lateralement,
  monterSurLaMarche,
  squat,
  surUneJambe,
} from './jambes';
import { POUCES_DEVANT, POUCES_EN_HAUT, PRONATION, brasPendants, melangerLesAxes } from './membres';
import {
  BRAS_CROISES,
  LE_LONG,
  MAIN_SUR_LA_HANCHE,
  allonge,
  assis,
  debout,
  jambeVers,
  poteau,
  surLeBuste,
  mainOuverteSurLeBuste,
} from './postures';
import {
  DE_FACE,
  accroupi,
  surUneJambe as surUneJambeSuspendue,
  seTenirAuxSangles,
} from './sangles';
import { MAINS_AUX_TEMPES, MAINS_LE_LONG_DU_CORPS, aGenoux } from './tronc';
import {
  avecDecor,
  avecLesBras,
  bandeAutourDes,
  dUnSeulBras,
  enMiroir,
  haltereSur,
  kettlebellSur,
  surChaquePose,
  surEleve,
  tigeSur,
  unCotePuisLAutre,
} from './variantes';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const SERRER_LES_FESSIERS: Repetition = { ...TENIR_LE_PONT, effortAller: 'concentrique' };
const DESCENDRE_D_ABORD = LENT_A_LA_DESCENTE;

interface Arete {
  appui?: [haut: number, devant: number];
  de?: number;
  a?: number;
}
const surLArete =
  ({ appui = [0.4, -0.25], de = -50, a = -90 }: Arete = {}): ((part: number) => Appui) =>
  (part) => {
    const penche = melanger(de, a, part);
    const [haut, devant] = surLeThorax({ bassin: [0, 0, 0], penche }, [0.05, -0.13]);
    return {
      bassin: [0, appui[0] - haut, appui[1] - devant],
      penche,
      tete: melanger(20, 34, part),
      jambe: { pied: [0.17, 0, 0.52], ouverture: 12, genou: [0.3, 1, 0.3] },
    };
  };

const BRAS_SUR_LE_BANC: Bras = {
  bras: [1, -0.12, 0.05],
  avant: [0.35, 0.1, 1],
  paume: [0.3, 0, 1],
};
const TALON_AVANCE: Jambe = { pied: [0.17, 0, 0.7], talon: -22, genou: [0.3, 1, 0.3] };
const TENIR_SUR_LES_HANCHES = surLeBuste([0.15, 1.02, 0.17], [1, -0.1, -0.5], [-1, 0, 0]);

const SUPPORT_DES_TALONS: Decor = { type: 'banc', de: [-0.4, 0.33, 0.68], a: [0.4, 0.33, 0.68] };
const talonsSurLeSupport = (bassin: Triplet, ecart = 0.15): Jambe =>
  jambeVers(bassin, [0.45, 0.62], { ecart, genou: [1, 0.2], pointe: [0.12, 1, 0.35] });

const HANCHE = 0.0937;
// WHY: la cheville croisée doit rester posée sur le genou d'appui pendant que le bassin monte. Elle se
// calcule donc depuis ce genou, et l'autre genou s'ouvre sur le côté.
const croiserSurLeGenou = (cuisseDAppui: Triplet): Jambe => {
  const longueur = Math.hypot(...cuisseDAppui);
  const genou = cuisseDAppui.map((axe) => (axe / longueur) * 0.4137);
  const cheville = [genou[0] + 2 * HANCHE - 0.05, genou[1] * 0.92 + 0.07, genou[2] * 0.92 - 0.01];
  const milieu = cheville.map((axe) => axe / 2);
  const reste = Math.sqrt(Math.max(0.01, 0.4146 ** 2 - (Math.hypot(...cheville) / 2) ** 2));
  const versLExterieur = [-0.86, 0.34, 0.38].map((axe) => axe * reste);
  const pli = milieu.map((axe, rang) => axe + versLExterieur[rang]);
  return {
    cuisse: [-pli[0], pli[1], pli[2]],
    tibia: [-(cheville[0] - pli[0]), cheville[1] - pli[1], cheville[2] - pli[2]],
    genou: [1, 0.4, 0.4],
    pointe: [-0.35, 0.5, 0.8],
  };
};

const coussinSurLesHanches: Decor[] = [
  tigeSur('bassin', [-0.24, 0.05, 0.19], [0.24, 0.05, 0.19], 0.058, 'cuir'),
  ...[-1, 1].map(
    (cote): Decor => ({
      type: 'tige',
      de: { os: 'bassin', ecart: [cote * 0.3, 0.05, 0.19], tourne: true },
      a: [cote * 0.34, 0.5, -0.62],
      rayon: 0.024,
      matiere: 'fonte',
    }),
  ),
  tigeSur('bassin', [-0.32, 0.05, 0.19], [0.32, 0.05, 0.19], 0.02, 'fonte'),
  ...[-1, 1].map((cote): Decor => poteau(cote * 0.34, -0.62, 0.53)),
];

const bandeSurLesHanches: Decor[] = [
  ...[-1, 1].map(
    (cote): Decor => ({
      type: 'tige',
      de: [cote * 0.52, 0.04, 0.04],
      a: { os: 'bassin', ecart: [cote * 0.15, 0.02, 0.14], tourne: true },
      rayon: 0.012,
      matiere: 'caoutchouc',
    }),
  ),
  tigeSur('bassin', [-0.15, 0.02, 0.14], [0.15, 0.02, 0.14], 0.012, 'caoutchouc'),
  ...[-1, 1].flatMap((cote) => haltereAuSol(cote * 0.52, 0.04)),
];

const GRENOUILLE = (part: number): Partial<Pose> => ({
  jambe: {
    pied: [0.05, -0.03, 0.34],
    versant: -68,
    ouverture: 24,
    genou: [1, melanger(0.35, 0.5, part), 0.25],
  },
});

const mainsOuvertes = (bras: Bras): Bras => ({ ...bras, prise: undefined, paume: [0, -1, 0.12] });

const enDiagonale: Chemin = (part) => {
  const { bras, ...appui } = auFilDesJambes(
    64,
    { tibia: 5 },
    { ecart: 0.2, devant: [0.14, 0.17, 0.2], prise: [-1, 0, 0.35] },
  )(part);
  const [, y, z] = bras.main!;
  return {
    ...appui,
    torsion: -12 * part,
    bras: { ...bras, main: [melanger(0.2, -0.07, part), y - 0.02 * part, z] },
    brasDroit: MAIN_SUR_LA_HANCHE,
  };
};

const PLATEFORME = 0.12;
const PLATEFORME_DU_DEFICIT: Decor = {
  type: 'caisson',
  lieu: [0, PLATEFORME / 2, 0.02],
  taille: [0.64, PLATEFORME, 0.48],
};
const roumainEnDeficit = (prise: Triplet, ecart: number, devant: number[]): Geste => ({
  porte: 'mains',
  azimut: 66,
  decor: [PLATEFORME_DU_DEFICIT],
  cles: repeter(
    auFilDesJambes(76, { tibia: 4, hauteur: PLATEFORME }, { ecart, devant, prise }),
    EN_DESCENDANT_D_ABORD,
  ),
});

const APPUI_DE_LA_POINTE: Jambe = { pied: [0.12, 0, -0.34], talon: 40, genou: [0.08, 0, 1] };

const MAINS_AUX_EPAULES = surLeBuste([0.17, 1.47, 0.1], [0.5, -1, 0.2], [0.4, 1, 0]);
const BANDE_SUR_LA_NUQUE: Decor[] = [-1, 1].flatMap((cote): Decor[] => [
  {
    type: 'tige',
    de: [cote * 0.14, 0.02, 0.03],
    a: { os: 'thorax', ecart: [cote * 0.15, 0.22, 0.1], tourne: true },
    rayon: 0.012,
    matiere: 'caoutchouc',
  },
  tigeSur('thorax', [cote * 0.15, 0.22, 0.1], [cote * 0.06, 0.29, -0.09], 0.012, 'caoutchouc'),
  tigeSur('thorax', [0, 0.29, -0.095], [cote * 0.06, 0.29, -0.09], 0.012, 'caoutchouc'),
]);
const MAINS_DERRIERE_LA_NUQUE = mainOuverteSurLeBuste([0.2, 1.635, -0.06], [1, -0.35, 0.1], 10);

const BUSTE_SUR_LES_TAQUETS = 74;
const seRedresser: Chemin = (part) =>
  sInclinerAvec(BARRE_SUR_LE_DOS, BUSTE_SUR_LES_TAQUETS, 8)(1 - part);
const DEPUIS_LES_TAQUETS: Repetition = {
  aller: 1.3,
  retour: 2.1,
  enBas: 0.7,
  enHaut: 0.35,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
const [HAUTEUR_DES_TAQUETS, TAQUETS_DEVANT] = surLeThorax(seRedresser(0), [0.24, -0.14]);
const RACK_ET_TAQUETS: Decor[] = [-0.6, 0.6].flatMap((x): Decor[] => [
  poteau(x, TAQUETS_DEVANT + 0.28),
  poteau(x, TAQUETS_DEVANT - 0.3),
  {
    type: 'tige',
    de: [x, HAUTEUR_DES_TAQUETS - 0.045, TAQUETS_DEVANT - 0.3],
    a: [x, HAUTEUR_DES_TAQUETS - 0.045, TAQUETS_DEVANT + 0.28],
    rayon: 0.024,
    matiere: 'acier',
  },
]);
const CHAINES_DU_RACK: Decor[] = [-0.56, 0.56].map((x) => ({
  type: 'tige',
  de: [x, 2.3, TAQUETS_DEVANT],
  a: { os: 'thorax', ecart: [x, 0.243, -0.143], tourne: true },
  rayon: 0.014,
  matiere: 'acier',
}));
const PORTIQUE: Decor[] = [{ type: 'barreFixe', hauteur: 2.3, z: TAQUETS_DEVANT, largeur: 1.5 }];

const COUSSIN_DU_GHD = 0.86;
const seRedresserSurLesGenoux: Chemin = (part) => {
  const angle = melanger(92, 6, part) / EN_DEGRES;
  return {
    bassin: [0, COUSSIN_DU_GHD + 0.075 + 0.4137 * Math.cos(angle), 0.4137 * Math.sin(angle)],
    penche: melanger(92, 6, part),
    dos: -3,
    tete: melanger(-12, 0, part),
    bras: BRAS_CROISES,
    jambe: {
      cuisse: [0.02, -Math.cos(angle), -Math.sin(angle)],
      tibia: [0, 0.01, -1],
      genou: [0, 0, 1],
      pointe: [0.05, -1, -0.05],
    },
  };
};
const GHD: Decor[] = [
  {
    type: 'tige',
    de: [-0.26, COUSSIN_DU_GHD - 0.1, 0.1],
    a: [0.26, COUSSIN_DU_GHD - 0.1, 0.1],
    rayon: 0.12,
    matiere: 'cuir',
  },
  { type: 'boudin', membre: 'chevilles', devant: -0.1 },
  { type: 'caisson', lieu: [0, 0.86, -0.53], taille: [0.56, 0.4, 0.03] },
  ...[0.1, -0.53].flatMap((z) => [-0.2, 0.2].map((x) => poteau(x, z, 0.74))),
  {
    type: 'tige',
    de: [0, 0.34, 0.1],
    a: [0, 0.34, -0.53],
    rayon: 0.035,
    matiere: 'fonte',
  },
];

const bustePendant = (part: number): Pose => ({
  bassin: [0, 0.6, 0.02],
  penche: melanger(118, 88, part),
  dos: melanger(14, -4, part),
  tete: melanger(8, -6, part),
  bras: MAINS_AUX_TEMPES,
  jambe: {
    cuisse: [0.05, -0.02, -1],
    tibia: [0, -0.02, -1],
    genou: [0, -1, 0],
    pointe: [0, -0.5, -1],
  },
});
const TENU_PAR_LES_CHEVILLES: Decor[] = [
  { type: 'banc', de: [0, 0.4, -1.0], a: [0, 0.4, -0.02] },
  { type: 'boudin', membre: 'chevilles', devant: -0.1 },
];

const JAMBES_AU_LARGE: Jambe = { pied: [0.34, 0, 0.26], ouverture: 28, genou: [0.7, 0.6, 0.8] };
const GROS_BALLON = 0.3;
const surLeBallonDuVentre: Chemin = (part) => ({
  bassin: [0, 0.685, -0.15],
  penche: melanger(92, 58, part),
  dos: melanger(26, -6, part),
  tete: melanger(4, -8, part),
  bras: mainOuverteSurLeBuste([0.2, 1.635, -0.06], [1, -0.35, 0.1], 10),
  jambe: { pied: [0.2, 0, -0.8], talon: 58, genou: [0.05, -0.3, 1] },
});

const tigeEnTravers = (y: number, z: number, demi: number, rayon: number): Decor => ({
  type: 'tige',
  de: { os: 'mains', ecart: [-demi, y, z] },
  a: { os: 'mains', ecart: [demi, y, z] },
  rayon,
  matiere: 'fonte',
});
// WHY: les engins de force athlétique se soulèvent de l'intérieur : deux poignées le long des cuisses
// et toute la charge derrière. Le cadre suit les mains, jamais l'inverse.
export const CADRE_CHARGE: Decor[] = [
  ...['mainG', 'mainD'].map(
    (os): Decor => ({
      type: 'tige',
      de: { os, ecart: [0, 0, 0.42] },
      a: { os, ecart: [0, 0, -0.95] },
      rayon: 0.019,
      matiere: 'acier',
    }),
  ),
  tigeEnTravers(0, 0.42, 0.33, 0.019),
  tigeEnTravers(0, -0.95, 0.62, 0.024),
  ...[-0.56, -0.46, 0.46, 0.56].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'mains', ecart: [x - 0.028, 0, -0.95] },
      a: { os: 'mains', ecart: [x + 0.028, 0, -0.95] },
      rayon: 0.2,
      matiere: 'fonte',
    }),
  ),
];

const BRAS_DE_BALANCIER: Bras = {
  bras: [0.9, -0.7, 0.1],
  avant: [0.8, -0.5, 0.25],
  paume: [1, -0.2, 0.3],
};

// WHY: au moulin, ce n'est pas le dos qui se plie sur le côté. Les pieds tournent, la hanche sort sous
// la charge et le buste s'incline d'un bloc autour d'elle, le bras chargé restant à l'aplomb.
export const moulin: Chemin = (part) => {
  const appui: Appui = {
    bassin: [melanger(0, 0.17, part), melanger(0.875, 0.81, part), melanger(0, -0.09, part)],
    roulis: melanger(0, 66, part),
    lacet: melanger(-6, -26, part),
    penche: melanger(0, 24, part),
    flanc: melanger(0, 6, part),
    torsion: melanger(0, 22, part),
    regard: melanger(0, 34, part),
    oreille: melanger(0, -10, part),
    jambe: { pied: [0.26, 0, -0.06], ouverture: -24, genou: [0.05, 0, 1] },
    jambeDroite: { pied: [0.3, 0, 0.1], ouverture: 42, genou: [0.5, 0, 1] },
  };
  return {
    ...appui,
    bras: { bras: [0.02, 1, 0], avant: [0, 1, 0], prise: [0.2, 0, 1], coude: [1, 0, -0.3] },
    brasDroit: {
      main: [melanger(0.26, 0.34, part), melanger(0.86, 0.3, part), melanger(0.1, 0.09, part)],
      coude: [0.6, 0.2, -0.6],
      paume: [0.1, -1, 0.15],
    },
  };
};

const reculerDepuis =
  (bras: Bras, marche: number): Chemin =>
  (part) => {
    const { bassin, jambe, jambeDroite, ...pose } = reculer(bras)(part);
    const [ecart, haut, z] = jambeDroite!.pied!;
    return {
      ...pose,
      bassin: [bassin[0], bassin[1] + melanger(marche, 0.04, part), bassin[2]],
      jambe: { ...jambe, pied: [jambe.pied![0], marche, jambe.pied![2]] },
      jambeDroite: {
        ...jambeDroite,
        pied: [ecart, haut + selon(part, marche, marche, marche * 0.6, 0, 0, 0), z],
      },
    };
  };
const MARCHE_DE_FENTE = 0.14;
const PETITE_MARCHE: Decor = {
  type: 'caisson',
  lieu: [0, MARCHE_DE_FENTE / 2, 0.03],
  taille: [0.56, MARCHE_DE_FENTE, 0.42],
};

const POTEAU_DE_COTE = poteau(-0.46, 0.3);
const SUR_LE_POTEAU = (hauteur: number): Bras => ({
  main: [0.46, hauteur, 0.3],
  coude: [0.6, -1, -0.2],
  prise: POUCES_EN_HAUT,
  vide: true,
});

const croiserEnEquilibre = (part: number): Appui => {
  const { jambeDroite: _, ...appui } = surUneJambeSuspendue(part * 0.82);
  return {
    ...appui,
    jambeDroite: {
      cuisse: melangerLesAxes([0.02, -1, 0.16], [-0.42, -0.72, -0.5], part),
      tibia: melangerLesAxes([0, -1, -0.42], [-0.4, 0.02, -1], Math.min(1, part * 2.6)),
      pointe: melangerLesAxes([0, -0.3, 1], [0, -1, -0.3], part),
      genou: [0, 0, 1],
    },
  };
};

const POIGNEES_SOUS_LES_BRAS = surLeBuste([0.24, 1.3, 0.13], [0.4, -0.3, -1], [1, 0, 0]);
const partirEnSprint: Chemin = (part) => {
  const angle = melanger(0, 21, part) / EN_DEGRES;
  return {
    bassin: [
      0,
      selon(part, 0.57, 0.72, 0.84, 0.905),
      selon(part, 0.06, 0.12, 0.21, 0.0 + 0.829 * Math.sin(angle)),
    ],
    penche: selon(part, 42, 34, 26, 20),
    tete: selon(part, -20, -16, -12),
    bras: POIGNEES_SOUS_LES_BRAS,
    jambe: { pied: [0.1, 0, 0.12], talon: selon(part, 0, 4, 16, 28), genou: [0.08, 0, 1] },
    jambeDroite: ramenerLeGenou(part, -0.62),
  };
};

export function ramenerLeGenou(part: number, depuis: number): Jambe {
  if (part < 0.3) {
    const debut = part / 0.3;
    return {
      pied: [0.11, melanger(0, 0.07, debut), melanger(depuis, depuis + 0.2, debut)],
      talon: melanger(54, 72, debut),
      genou: [0.05, -0.2, 1],
    };
  }
  const suite = (part - 0.3) / 0.7;
  return {
    cuisse: [0.04, selon(suite, -0.95, -0.8, -0.3, 0.06), selon(suite, -0.4, 0.4, 0.95, 1)],
    tibia: [0, selon(suite, -0.35, -0.5, -0.9, -1), selon(suite, -0.95, -0.9, -0.45, 0.02)],
    pointe: [0, selon(suite, -0.9, -0.5, 0.0), selon(suite, -0.2, 0.8, 1)],
    genou: [0, 0, 1],
  };
}

const BRAS_DE_COURSE = {
  avant: { bras: [0.18, -0.75, 0.72], avant: [-0.1, 0.62, 0.8], prise: [0, 1, 0] } as Bras,
  arriere: { bras: [0.2, -0.75, -0.72], avant: [0, -0.45, 0.9], prise: [0, 1, 0] } as Bras,
};
const melangerLesBras = (a: Bras, b: Bras, part: number): Bras => ({
  bras: melangerLesAxes(a.bras!, b.bras!, part),
  avant: melangerLesAxes(a.avant!, b.avant!, part),
  prise: [0, 1, 0],
});
const surgirDeLaFente: Chemin = (part) => ({
  bassin: [0, selon(part, 0.53, 0.7, 0.87, 0.945), selon(part, -0.34, -0.22, -0.06, 0.02)],
  penche: selon(part, 22, 18, 10, 4),
  tete: -6,
  bras: melangerLesBras(BRAS_DE_COURSE.arriere, BRAS_DE_COURSE.avant, 1 - part),
  brasDroit: melangerLesBras(BRAS_DE_COURSE.avant, BRAS_DE_COURSE.arriere, 1 - part),
  jambe: { pied: [0.1, 0, 0], talon: selon(part, 0, 0, 6, 16), genou: [0.08, 0, 1] },
  jambeDroite: ramenerLeGenou(part, -0.88),
});
const EXPLOSER: Repetition = {
  aller: 0.6,
  retour: 1.3,
  enHaut: 0.5,
  enBas: 0.3,
  paliers: 9,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};

const FENTE_PIED_SURELEVE = 0.13;
const piedAvantSureleve: Chemin = (part) => {
  const pose = enFente(BRAS_PENDANTS)(part);
  return {
    ...pose,
    bassin: [0, melanger(0.86, 0.505, part), melanger(-0.02, 0.05, part)],
    jambe: { ...pose.jambe, pied: [0.12, FENTE_PIED_SURELEVE, 0.35] },
  };
};

const PIED_DANS_LA_SANGLE: Triplet = [-0.13, 2.35, -0.72];

const deCoteAuxSangles = (part: number): Appui => ({
  bassin: [0, selon(part, 0.905, 0.86, 0.7, 0.5), selon(part, 0, -0.06, -0.16, -0.24)],
  penche: selon(part, 1, 12, 26, 36),
  dos: -4,
  tete: -selon(part, 0, 14),
  jambe: { pied: [0.1, 0, 0] },
});
const pasDeCoteAuxSangles: Chemin = (part) => {
  const { bras, ...pose } = seTenirAuxSangles(deCoteAuxSangles)(part);
  const lateral = selon(part, 0, 0.12, 0.25, 0.33);
  const [x, y, z] = bras.main!;
  return {
    ...pose,
    bassin: [lateral, pose.bassin[1], pose.bassin[2]],
    bras: { ...bras, main: [x + lateral * 0.85, y, z] },
    brasDroit: { ...bras, main: [x - lateral * 0.85, y, z] },
    jambe: {
      pied: [selon(part, 0.1, 0.42, 0.56, 0.56), selon(part, 0, 0.05, 0, 0), 0],
      ouverture: 14 * part,
      genou: [0.4, 0, 1],
    },
    jambeDroite: { pied: [0.1, 0, 0], ouverture: 4, genou: [0.1, 0, 1] },
  };
};

const MAINS_JOINTES: Bras = surLeBuste([0.03, 1.27, 0.25], [0.8, -0.5, 0], [0, 1, 0.2]);
const marcherEnTournant = (): Cle[] =>
  marcherEnFente(MAINS_JOINTES).flatMap((cle, rang) => {
    const sens = rang ? -1 : 1;
    return [
      { ...cle, duree: 1.7, pause: 0.1 },
      {
        pose: { ...cle.pose, torsion: 38 * sens, regard: 8 * sens },
        duree: 0.7,
        pause: 0.35,
        effort: 'concentrique',
      },
      { pose: cle.pose, duree: 0.6, effort: 'passage' },
    ];
  });

// WHY: la kettlebell change de main sous la cuisse avant, tout en bas de la fente. Elle a sa propre
// trajectoire : dans une main, puis dans l'autre, jamais au milieu des deux.
const passerSousLaCuisse = (): Cle[] => {
  const AU_BOUT_DU_BRAS: Bras = {
    bras: [0.2, -1, 0],
    avant: [0.05, -1, 0.05],
    prise: POUCES_DEVANT,
  };
  const LIBRE: Bras = { bras: [0.3, -1, 0.1], avant: [0.15, -0.8, 0.5], paume: [0, -0.6, 0.8] };
  const debutant: Pose = debout({
    bras: LIBRE,
    brasDroit: AU_BOUT_DU_BRAS,
    bassin: [0, 0.905, -0.4],
  });
  const enBas = enFente(LE_LONG, [4, 20])(1);
  const dansLaMain = (cote: number, haut: number, z: number): Partial<Pose> => ({
    objet: [cote * 0.29, haut, z],
    vol: 1,
  });
  const passage: Pose = {
    ...enBas,
    penche: 34,
    dos: 6,
    tete: -14,
    bras: { main: [0.2, 0.32, 0.2], coude: [1, 0.2, -0.2], prise: POUCES_DEVANT },
    brasDroit: { main: [0.03, 0.32, 0.2], coude: [0.8, 0.2, -0.4], prise: POUCES_DEVANT },
    objet: [0.06, 0.31, 0.2],
    vol: 1,
  };
  const jambesReunies = { ...debutant.jambe, pied: [0.11, 0, -0.42] as Triplet };
  const depart: Pose = {
    ...debutant,
    jambe: jambesReunies,
    ...dansLaMain(-1, 0.72, -0.36),
  };
  const arrivee: Pose = {
    ...depart,
    bras: AU_BOUT_DU_BRAS,
    brasDroit: LIBRE,
    ...dansLaMain(1, 0.72, -0.36),
  };
  const avance: Pose = {
    ...depart,
    bassin: [0, 0.82, -0.18],
    penche: 10,
    jambe: { pied: [0.12, 0.07, 0.24], talon: -8, genou: [0.08, 0, 1] },
    jambeDroite: { pied: [0.11, 0, -0.45], talon: 26, genou: [0.05, 0, 1] },
    ...dansLaMain(-1, 0.63, -0.12),
  };
  const revient: Pose = {
    ...avance,
    bras: AU_BOUT_DU_BRAS,
    brasDroit: LIBRE,
    ...dansLaMain(1, 0.63, -0.12),
  };
  const unCote: Cle[] = [
    {
      pose: passage,
      duree: 1.6,
      pause: 0.35,
      effort: 'excentrique',
      par: [{ part: 0.45, pose: avance }],
    },
    {
      pose: arrivee,
      duree: 1.2,
      pause: 0.35,
      effort: 'concentrique',
      par: [{ part: 0.55, pose: revient }],
    },
  ];
  return [
    ...unCote,
    ...unCote.map((cle) => ({
      ...cle,
      pose: enMiroir(cle.pose),
      par: cle.par?.map(({ part, pose }) => ({ part, pose: enMiroir(pose) })),
    })),
  ];
};

const sAsseoirSurLesTalons: Chemin = (part) => ({
  ...aGenoux(melanger(-3, -60, part)),
  penche: melanger(3, 27, part),
  dos: -4,
  tete: melanger(0, -12, part),
  bras: BARRE_SUR_LE_DOS,
});

const FACE_AU_COUSSIN = accroupir({
  bras: surLeBuste([0.25, 1.4, 0.2], [0.8, -1, -0.1], [0, 1, 0.2]),
  charge: [0.2, 0.0],
  aplomb: 0.02,
  tibia: [3, 24],
  cuisse: [4, 98],
});
const COUSSIN_DE_FACE: Decor[] = [
  {
    type: 'caisson',
    lieu: { os: 'thorax', ecart: [0, -0.02, 0.19], tourne: true },
    taille: [0.34, 0.5, 0.06],
    matiere: 'cuir',
  },
  ...[-1, 1].flatMap((cote): Decor[] => [
    tigeSur('thorax', [cote * 0.13, 0.25, 0.17], [cote * 0.13, 0.27, -0.06], 0.045, 'cuir'),
    {
      type: 'tige',
      de: [cote * 0.33, 0.12, 0.62],
      a: [cote * 0.33, 1.95, 0.12],
      rayon: 0.024,
      matiere: 'fonte',
    },
  ]),
  tigeSur('thorax', [-0.33, 0.05, 0.23], [0.33, 0.05, 0.23], 0.022, 'fonte'),
];

const barreDansLeDos: Chemin = (part) => {
  const appui: Appui = {
    ...surLesPieds({
      tibia: melanger(3, 30, Math.sin((part * Math.PI) / 2)),
      cuisse: melanger(4, 86, part),
      ecart: 0.17,
      ouverture: 14,
      talon: melanger(0, 10, part),
    }),
    penche: melanger(3, 27, part),
    dos: -4,
    omoplates: 12,
    tete: melanger(0, -10, part),
  };
  return {
    ...appui,
    bras: {
      main: brasPendants(appui, 0.3, appui.bassin[2] - melanger(0.165, 0.18, part)),
      coude: [0.5, 0, -1],
      prise: PRONATION,
    },
  };
};

const RAMPE = 1.04;
const TENIR_LA_RAMPE: Bras = {
  main: [0.24, RAMPE, 0.36],
  coude: [0.7, -1, -0.2],
  prise: PRONATION,
};
const accroupiCeinture: Chemin = (part) => ({
  ...accroupir({ ...SANS_CHARGE, tibia: [3, 30], cuisse: [4, 98], aplomb: 0.0 })(part),
  bras: TENIR_LA_RAMPE,
});
const CEINTURE = tigeSur('bassin', [0, 0.07, 0.15], [0, -0.13, 0.12], 0.012, 'toile');
const MACHINE_A_CEINTURE: Decor[] = [
  {
    type: 'tige',
    de: { os: 'bassin', ecart: [0, 0.03, 0.14], tourne: true },
    a: [0, 0.03, 0.05],
    rayon: 0.009,
    matiere: 'acier',
  },
  tigeSur('bassin', [-0.15, 0.06, 0.06], [0, 0.03, 0.14], 0.016, 'toile'),
  tigeSur('bassin', [0.15, 0.06, 0.06], [0, 0.03, 0.14], 0.016, 'toile'),
  { type: 'caisson', lieu: [0, 0.02, 0.05], taille: [0.12, 0.04, 0.12] },
  { type: 'tige', de: [-0.36, RAMPE - 0.02, 0.36], a: [0.36, RAMPE - 0.02, 0.36], rayon: 0.02 },
  poteau(-0.36, 0.36, RAMPE),
  poteau(0.36, 0.36, RAMPE),
];
const POIDS_A_LA_CEINTURE: Decor[] = [
  CEINTURE,
  tigeSur('bassin', [-0.15, 0.06, 0.06], [0, 0.03, 0.14], 0.016, 'toile'),
  tigeSur('bassin', [0.15, 0.06, 0.06], [0, 0.03, 0.14], 0.016, 'toile'),
  {
    type: 'tige',
    de: { os: 'bassin', ecart: [0, 0.03, 0.14], tourne: true },
    a: { os: 'bassin', ecart: [0, -0.42, 0.1] },
    rayon: 0.009,
    matiere: 'acier',
  },
  {
    type: 'tige',
    de: { os: 'bassin', ecart: [-0.03, -0.55, 0.1] },
    a: { os: 'bassin', ecart: [0.03, -0.55, 0.1] },
    rayon: 0.14,
    matiere: 'fonte',
  },
];
const HAUTEUR_DES_BANCS = 0.42;

const PIEDS_EN_AVANT: Jambe = { pied: [0.16, 0, 0.37], ouverture: 12, genou: [0.3, 0.3, 1] };
const adosseALaBarre: Chemin = (part) => ({
  bassin: [0, melanger(0.825, 0.47, part), 0],
  penche: melanger(2, 5, part),
  dos: -3,
  bras: BARRE_SUR_LE_DOS,
  jambe: PIEDS_EN_AVANT,
});

const HALTERES_AU_ZENITH = surLeBuste([0.27, 2.07, -0.03], [1, 0, -0.3], POUCES_DEVANT);
const AU_ZENITH_D_UN_BRAS = surLeBuste([0.22, 2.08, -0.03], [1, 0, -0.3], POUCES_DEVANT);

const CALE_DES_TALONS: Decor = {
  type: 'caisson',
  lieu: [0, 0.018, -0.07],
  taille: [0.62, 0.036, 0.11],
};
const talonsSureleves = (geste: Geste): Geste =>
  avecDecor(
    surChaquePose(geste, (pose) => ({
      ...pose,
      bassin: [pose.bassin[0], pose.bassin[1] + 0.034, pose.bassin[2] + 0.012],
      jambe: { ...pose.jambe, talon: 11 },
    })),
    CALE_DES_TALONS,
  );

const HAUTEUR_DU_CHARIOT = 0.56;
const PLATEAU_VERTICAL = 0.86;
const surLeChariotCouche: Chemin = (part) => {
  const bassin: Triplet = [0, HAUTEUR_DU_CHARIOT, melanger(0.03, 0.44, part)];
  return {
    bassin,
    penche: -86,
    tete: 10,
    bras: { ...surLeBuste([0.3, 1.38, 0.14], [0.8, -1, 0]), pronation: 90 },
    jambe: {
      ...jambeVers(bassin, [0.68, PLATEAU_VERTICAL - 0.1], {
        ecart: 0.17,
        genou: [1, 0.1],
        pointe: [0.14, 1, 0.02],
      }),
    },
  };
};
const CHARIOT_COUCHE: Decor[] = [
  {
    type: 'caisson',
    lieu: { os: 'thorax', ecart: [0, -0.02, -0.17], tourne: true },
    taille: [0.42, 1.0, 0.07],
    matiere: 'cuir',
  },
  ...[-1, 1].flatMap((cote): Decor[] => [
    tigeSur('thorax', [cote * 0.14, 0.27, -0.15], [cote * 0.14, 0.27, 0.05], 0.045, 'cuir'),
    {
      type: 'tige',
      de: [cote * 0.24, 0.3, -1.15],
      a: [cote * 0.24, 0.3, PLATEAU_VERTICAL],
      rayon: 0.022,
      matiere: 'acier',
    },
    poteau(cote * 0.24, -1.1, 0.3),
  ]),
  { type: 'caisson', lieu: [0, 0.66, PLATEAU_VERTICAL + 0.03], taille: [0.66, 0.72, 0.05] },
];

const sissyAssis = (bras: Bras): Chemin => {
  return (part) => ({
    ...surLesPieds({
      tibia: melanger(1, -3, part),
      cuisse: melanger(2, 84, part),
      ecart: 0.13,
      ouverture: 4,
    }),
    penche: melanger(0, 9, part),
    tete: -4 * part,
    bras,
  });
};
const POSTE_DE_SISSY: Decor[] = [
  { type: 'tige', de: [-0.24, 0.36, -0.12], a: [0.24, 0.36, -0.12], rayon: 0.055, matiere: 'cuir' },
  { type: 'tige', de: [-0.24, 0.135, 0.1], a: [0.24, 0.135, 0.1], rayon: 0.045, matiere: 'cuir' },
  poteau(-0.26, -0.12, 0.38),
  poteau(0.26, -0.12, 0.38),
  { type: 'caisson', lieu: [0, 0.008, 0.02], taille: [0.62, 0.016, 0.62] },
];

const pistoletAuPoteau: Chemin = (part) => ({
  ...surUneJambe(BRAS_TENDUS, [0.12, 0.02])(part),
  bras: {
    main: [0.42, melanger(1.16, 0.84, part), 0.36],
    coude: [0.7, -1, -0.2],
    prise: POUCES_EN_HAUT,
  },
  brasDroit: BRAS_TENDUS,
});

const AU_FOND = accroupir({
  ...GOBELET,
  tibia: [3, 38],
  cuisse: [4, 113],
  ecart: 0.22,
  ouverture: 26,
});
const ouvrirLesHanches = (): Cle[] => {
  const bas = AU_FOND(1);
  const pousser = (cote: number): Pose => ({
    ...bas,
    bassin: [cote * 0.07, bas.bassin[1], bas.bassin[2]],
    roulis: cote * -4,
    flanc: cote * 4,
    jambe: { ...bas.jambe, genou: [cote > 0 ? 0.9 : 0.5, 0, 1] },
    jambeDroite: { ...bas.jambe, genou: [cote > 0 ? 0.5 : 0.9, 0, 1] },
  });
  const passage = { duree: 1.1, pause: 0.5, effort: 'passage' as const };
  return [
    {
      pose: AU_FOND(0),
      duree: 1.4,
      pause: 0.4,
      effort: 'concentrique',
      par: jalonner((p) => AU_FOND(1 - p)),
    },
    { pose: bas, duree: 2, pause: 0.3, effort: 'excentrique', par: jalonner(AU_FOND) },
    { pose: pousser(1), ...passage },
    { pose: pousser(-1), ...passage },
    { pose: bas, duree: 0.7, pause: 0.1, effort: 'passage' },
  ];
};

const JAMBE_DANS_LE_VIDE = (part: number): Jambe => ({
  cuisse: [0.05, selon(part, -0.82, -0.9, -1), selon(part, 0.5, 0.42, 0.12)],
  tibia: [0, selon(part, -0.7, -0.9, -1), selon(part, -1, -0.6, -0.25)],
  genou: [0, 0, 1],
});
const BANDE_AU_DESSUS_DE_LA_CAISSE: Decor[] = [
  { type: 'barreFixe', hauteur: 2.42, z: 0.62, largeur: 1.3 },
  ...['mainG', 'mainD'].map(
    (os): Decor => ({
      type: 'tige',
      de: [0, 2.42, 0.62],
      a: { os },
      rayon: 0.011,
      matiere: 'caoutchouc',
    }),
  ),
];
const monterSansLAutreJambe: Chemin = (part) => {
  const pose = monterSurLaMarche(BRAS_PENDANTS, JAMBE_DANS_LE_VIDE)(part);
  return {
    ...pose,
    bras: {
      main: [0.09, selon(part, 1.42, 1.5, 1.72), selon(part, 0.52, 0.56, 0.6)],
      coude: [0.6, -1, -0.1],
      prise: POUCES_EN_HAUT,
    },
  };
};

const PETITE_CAISSE = 0.2;
const descendreDeCote: Chemin = (part) => {
  const { bassin, jambe } = surLesPieds({
    tibia: melanger(2, 24, part),
    cuisse: melanger(3, 55, part),
    ecart: 0.08,
    ouverture: 5,
    hauteur: PETITE_CAISSE,
  });
  return {
    bassin: [0.02, bassin[1], bassin[2]],
    penche: melanger(2, 26, part),
    dos: -3,
    tete: -10 * part,
    bras: {
      bras: [0.15, melanger(-0.8, -0.15, part), 1],
      avant: [-0.3, 0.1, 1],
      paume: [-0.3, 0.1, 1],
    },
    jambe,
    jambeDroite: {
      cuisse: melangerLesAxes([0.16, -1, 0.04], [0.16, -1, 0.3], part),
      tibia: melangerLesAxes([0.1, -1, -0.04], [0.1, -1, 0.24], part),
      pointe: melangerLesAxes([0.1, 0.1, 1], [0.1, 0.75, 1], part),
      genou: [0, 0, 1],
    },
  };
};
const CAISSE_D_UN_COTE: Decor = {
  type: 'caisson',
  lieu: [0.14, PETITE_CAISSE / 2, 0.03],
  taille: [0.3, PETITE_CAISSE, 0.42],
};
const descendreDevant: Chemin = (part) => {
  const { jambeDroite: _, ...pose } = descendreDeCote(part);
  return {
    ...pose,
    bassin: [0.045, pose.bassin[1], pose.bassin[2]],
    jambeDroite: {
      cuisse: melangerLesAxes([0.02, -1, 0.3], [0.02, -0.8, 0.75], part),
      tibia: melangerLesAxes([0, -1, 0.02], [0, -0.92, 0.5], part),
      pointe: [0, 0.35, 1],
      genou: [0, 0, 1],
    },
  };
};
const SOUS_LE_PIED_D_APPUI: Decor = {
  type: 'caisson',
  lieu: [0, PETITE_CAISSE / 2, -0.03],
  taille: [0.5, PETITE_CAISSE, 0.36],
};

// WHY: la jambe pousse vers le haut, le dos à plat. La barre est prise dans le creux du pied : elle ne
// peut monter que d'aplomb, donc la hanche ne quitte jamais le sol.
const BARRE_AU_DESSUS_DES_HANCHES = 0.1;
const pousserAuPlafond: Chemin = (part) => {
  const bassin: Triplet = [0, 0.13, 0];
  return {
    ...allonge({ bassin, bras: MAINS_LE_LONG_DU_CORPS }),
    penche: -90,
    jambe: jambeVers(bassin, [melanger(0.5, 0.92, part), BARRE_AU_DESSUS_DES_HANCHES], {
      ecart: 0.15,
      genou: [0, -1],
      pointe: [0.05, 0.12, -1],
    }),
  };
};
const BARRE_SOUS_LES_PIEDS: Decor[] = [
  {
    type: 'tige',
    de: { os: 'chevilles', ecart: [-1.0, 0.115, -0.05] },
    a: { os: 'chevilles', ecart: [1.0, 0.115, -0.05] },
    rayon: 0.0142,
  },
  ...[-0.86, -0.8, 0.8, 0.86].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'chevilles', ecart: [x - 0.02, 0.115, -0.05] },
      a: { os: 'chevilles', ecart: [x + 0.02, 0.115, -0.05] },
      rayon: 0.21,
      matiere: 'fonte',
    }),
  ),
  poteau(-0.64, BARRE_AU_DESSUS_DES_HANCHES - 0.05, 2.1),
  poteau(0.64, BARRE_AU_DESSUS_DES_HANCHES - 0.05, 2.1),
];

const versLesPointes: Chemin = (part) => {
  const talon = 40 * part;
  const { bassin, jambe } = surLesPieds({ tibia: 1, cuisse: 2, ecart: 0.18, ouverture: 16, talon });
  return { bassin, jambe, penche: 1, bras: BRAS_CROISES };
};
const squatPuisPointes = (): Cle[] => {
  const descendre = accroupir({ ...SANS_CHARGE, bras: BRAS_CROISES });
  return [
    { pose: descendre(1), duree: 1.8, pause: 0.3, effort: 'excentrique', par: jalonner(descendre) },
    {
      pose: descendre(0),
      duree: 1.2,
      effort: 'concentrique',
      par: jalonner((part) => descendre(1 - part)),
    },
    { pose: versLesPointes(1), duree: 0.6, pause: 1, effort: 'concentrique' },
    { pose: versLesPointes(0), duree: 0.9, pause: 0.2, effort: 'excentrique' },
  ];
};

const DISQUE_AU_SOL = 0.035;
const PAS = 0.92;
const poseDuDisque = (part: number, x: number, versLaGauche: boolean): Pose => {
  const { bassin, jambe, ...pose } = accroupir({ ...DOS_CHARGE, ecart: 0.3, ouverture: 26 })(part);
  const pied = (sens: 1 | -1, sureleve: boolean): Jambe => ({
    ...jambe,
    pied: [0.3 + sens * x, sureleve ? DISQUE_AU_SOL : 0, 0],
  });
  return {
    ...pose,
    bassin: [x, bassin[1] + DISQUE_AU_SOL / 2, bassin[2]],
    jambe: pied(1, versLaGauche),
    jambeDroite: pied(-1, !versLaGauche),
    objet: [x + (versLaGauche ? 0.3 : -0.3), DISQUE_AU_SOL / 2, 0.05],
    vol: 1,
  };
};
// WHY: après chaque montée, l'athlète enjambe le disque, puis le repousse du pied à l'endroit qu'il
// vient de quitter. Le squat suivant se fait donc un pas plus loin, l'autre pied surélevé.
const squatEtDisque = (): Cle[] => {
  const unCote = (sens: 1 | -1): Cle[] => {
    const versLaGauche = sens > 0;
    const depuis = (sens * -PAS) / 4;
    const [debutant, fini] = [
      poseDuDisque(0, depuis, versLaGauche),
      poseDuDisque(0, -depuis, !versLaGauche),
    ];
    const enjambee: Pose = {
      ...debutant,
      bassin: [-depuis + sens * 0.24, debutant.bassin[1], debutant.bassin[2]],
      jambe: {
        ...debutant.jambe,
        pied: [(versLaGauche ? 0.3 : -0.12) - depuis + (versLaGauche ? 0 : 0), 0, 0],
      },
      jambeDroite: {
        ...debutant.jambe,
        pied: [(versLaGauche ? -0.12 : 0.3) + depuis, 0, 0],
      },
    };
    const descendre = (part: number) => poseDuDisque(part, depuis, versLaGauche);
    return [
      {
        pose: descendre(1),
        duree: 1.8,
        pause: 0.2,
        effort: 'excentrique',
        par: jalonner(descendre),
      },
      {
        pose: descendre(0),
        duree: 1.3,
        pause: 0.2,
        effort: 'concentrique',
        par: jalonner((part) => descendre(1 - part)),
      },
      { pose: enjambee, duree: 0.9, pause: 0.1, effort: 'passage' },
      { pose: fini, duree: 0.8, pause: 0.2, effort: 'passage' },
    ];
  };
  return [...unCote(1), ...unCote(-1)];
};

const PENDULE: Triplet = [0, 1.95, 0.1];
const basculerAvecLePendule: Chemin = (part) => {
  const pose = surChariot(melanger(0.98, 0.56, part), melanger(0.13, 0.31, part));
  return { ...pose, penche: melanger(-30, -9, part), tete: melanger(16, 4, part) };
};

const tirerEnSeRelevant: Chemin = (part) => {
  const debutant = seTenirAuxSangles((essai) => ({
    ...accroupi(essai),
    bassin: [0, melanger(0.9, 0.5, essai), melanger(-0.2, -0.46, essai)],
    penche: melanger(-14, 10, essai),
    tete: melanger(8, -4, essai),
    jambe: { pied: [0.17, 0, 0.02], ouverture: 14, genou: [0.3, 0, 1] },
  }))(1 - part);
  const tire = Math.max(0, (part - 0.35) / 0.65);
  const contreLesCotes: Triplet = [0.24, ...surLeThorax(debutant, [-0.02, 0.13])];
  return {
    ...debutant,
    omoplates: melanger(-8, 14, tire),
    bras: {
      main: melangerLesAxes(debutant.bras.main!, contreLesCotes, tire),
      coude: melangerLesAxes([0.6, -1, -0.2], [0.3, -0.5, -1], tire),
      prise: POUCES_EN_HAUT,
    },
  };
};

const sauterAuxSangles = (): Cle[] => {
  const corps = (part: number): Appui => {
    if (part >= 0) return accroupi(part);
    const vol = -part;
    const talon = 46 * Math.min(1, vol * 2.2);
    const { bassin, jambe } = surLesPieds({
      tibia: 1,
      cuisse: 2,
      ecart: 0.17,
      ouverture: 12,
      talon,
    });
    const saut = 0.2 * Math.max(0, (vol - 0.45) / 0.55);
    return {
      bassin: [0, bassin[1] + saut, bassin[2]],
      penche: 2,
      jambe: { ...jambe, pied: [jambe.pied![0], saut, jambe.pied![2]] },
    };
  };
  const pose = seTenirAuxSangles(corps);
  return [
    {
      pose: pose(0.75),
      duree: 1.1,
      pause: 0.1,
      effort: 'excentrique',
      par: jalonner((p) => pose(0.75 * p)),
    },
    {
      pose: pose(-1),
      duree: 0.5,
      effort: 'explosif',
      par: [0.25, 0.5, 0.75].map((part) => ({ part, pose: pose(selon(part, 0.75, 0, -1)) })),
    },
    {
      pose: pose(0.3),
      duree: 0.5,
      effort: 'passage',
      par: [{ part: 0.55, pose: pose(-0.4) }],
    },
    { pose: pose(0), duree: 0.6, pause: 0.3, effort: 'passage' },
  ];
};

const avecBarreSurLeDos = (geste: Geste, reste: Partial<Geste> = {}): Geste =>
  avecLesBras(geste, BARRE_SUR_LE_DOS, { porte: 'dos', ...reste });

export const JAMBES_VARIANTES = differer({
  hipThrustAppuiDecale: () => ({
    azimut: 70,
    decor: [BANC_DES_OMOPLATES],
    cles: repeter(
      (part) => ({ ...surLArete()(part), bras: BRAS_SUR_LE_BANC, jambeDroite: TALON_AVANCE }),
      SERRER_LES_FESSIERS,
    ),
  }),
  hipThrustPiedsSureleves: () => ({
    porte: 'hanches',
    azimut: 72,
    decor: [BANC_DES_OMOPLATES, SUPPORT_DES_TALONS],
    cles: repeter((part) => {
      const appui = surLArete({ de: -44 })(part);
      return {
        ...appui,
        bras: MAINS_SUR_L_HALTERE_AUX_HANCHES,
        jambe: talonsSurLeSupport(appui.bassin),
      };
    }, SERRER_LES_FESSIERS),
  }),
  hipThrustFigureQuatre: () => ({
    porte: 'hanches',
    azimut: 52,
    decor: [BANC_DES_OMOPLATES, SUPPORT_DES_TALONS],
    cles: repeter((part) => {
      const appui = surLArete({ de: -46 })(part);
      const jambe = talonsSurLeSupport(appui.bassin, 0.08);
      return {
        ...appui,
        bras: MAINS_SUR_L_HALTERE_AUX_HANCHES,
        jambe,
        jambeDroite: croiserSurLeGenou(jambe.cuisse!),
      };
    }, SERRER_LES_FESSIERS),
  }),
  hipThrustKettlebell: () => ({
    azimut: 72,
    decor: [BANC_DES_OMOPLATES, ...kettlebellSur('bassin', [0, 0.05, 0.22])],
    cles: repeter((part) => {
      const appui = surLArete()(part);
      return { ...appui, bras: TENIR_SUR_LES_HANCHES };
    }, SERRER_LES_FESSIERS),
  }),
  hipThrustMachine: () => ({
    azimut: 70,
    decor: [
      { type: 'banc', de: [-0.3, 0.36, -0.42], a: [0.3, 0.36, -0.42], largeur: 0.34 },
      ...coussinSurLesHanches,
    ],
    cles: repeter(
      (part) => ({ ...surLArete()(part), bras: BRAS_SUR_LE_BANC }),
      SERRER_LES_FESSIERS,
    ),
  }),
  hipThrustBallon: () => ({
    azimut: 72,
    decor: [{ type: 'boule', lieu: [0, GROS_BALLON, -0.47], rayon: GROS_BALLON }],
    cles: repeter(
      (part) => ({
        ...surLArete({ appui: [0.58, -0.36], de: -48 })(part),
        bras: BRAS_CROISES,
        jambe: { pied: [0.19, 0, 0.44], ouverture: 12, genou: [0.3, 1, 0.3] },
      }),
      SERRER_LES_FESSIERS,
    ),
  }),
  pontFessierElastique: () => ({
    azimut: 64,
    decor: bandeAutourDes('genoux'),
    cles: repeter(
      pont((part) => ({
        jambe: { ...PONT, pied: [0.17, 0, 0.42], genou: [melanger(0.3, 0.5, part), 1, 0.3] },
      })),
      SERRER_LES_FESSIERS,
    ),
  }),
  pontFessierSousBande: () => ({
    azimut: 66,
    decor: bandeSurLesHanches,
    cles: repeter(
      pont(() => ({})),
      SERRER_LES_FESSIERS,
    ),
  }),
  pontFessierPiedsSureleves: () => ({
    porte: 'hanches',
    azimut: 70,
    decor: [{ type: 'banc', de: [-0.4, 0.2, 0.6], a: [0.4, 0.2, 0.6] }],
    cles: repeter((part) => {
      const { jambe: _, ...pose } = pont(() => ({}))(part);
      const bassin: Triplet = [0, melanger(0.125, 0.4, part), melanger(0, 0.05, part)];
      return {
        ...pose,
        bassin,
        penche: melanger(-88, -121, part),
        bras: MAINS_SUR_L_HALTERE_AUX_HANCHES,
        jambe: jambeVers(bassin, [0.325, 0.55], { ecart: 0.15, pointe: [0.1, 1, 0.4] }),
      };
    }, SERRER_LES_FESSIERS),
  }),
  pontGrenouille: () => ({
    azimut: 48,
    cles: repeter(pont(GRENOUILLE), { ...SERRER_LES_FESSIERS, aller: 0.9, retour: 1.2 }),
  }),
  extensionDeHancheElastique: () => ({
    ...ISOLATIONS.leverDeJambeArriere,
    porte: 'cheville',
    ancre: [-0.08, 0.14, 0.46],
  }),
  charniereLibre: () =>
    surChaquePose(
      {
        azimut: 66,
        cles: repeter(auFilDesJambes(68, { tibia: 4 }, { ecart: 0.17 }), EN_DESCENDANT_D_ABORD),
      },
      (pose) => ({ ...pose, bras: mainsOuvertes(pose.bras) }),
    ),
  charniereMainsAuxHanches: () => ({
    azimut: 68,
    cles: repeter(sInclinerAvec(MAIN_SUR_LA_HANCHE, 62, 4), EN_DESCENDANT_D_ABORD),
  }),
  charniereSuspendue: () => ({
    ...DE_FACE,
    azimut: 70,
    cles: repeter(
      seTenirAuxSangles((part) => ({
        ...enCharniere(64 * part, { tibia: melanger(1, 3, part), ecart: 0.15 }),
        dos: -4 * part,
      })),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  charniereUneJambeSuspendue: () => ({
    ...DE_FACE,
    azimut: 70,
    cles: repeter(
      seTenirAuxSangles((part) => {
        const { bras: _, ...appui } = surUnPied(68)(part);
        return appui;
      }),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveRoumainCroise: () => ({
    porte: 'mains',
    azimut: 38,
    cles: repeter(enDiagonale, EN_DESCENDANT_D_ABORD),
  }),
  souleveRoumainSumo: () => ({
    porte: 'mains',
    azimut: 36,
    cles: repeter(
      auFilDesJambes(
        64,
        { tibia: 3, ecart: 0.36, ouverture: 30, resserre: 17 },
        { ecart: 0.2, devant: [0.13, 0.115, 0.1] },
      ),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveRoumainEnDeficit: () => roumainEnDeficit(PRONATION, 0.28, [0.12, 0.1, 0.085]),
  souleveRoumainLevier: () => ({
    porte: 'mains',
    pivot: [0.36, 0.34, -1.05],
    azimut: 60,
    cles: repeter(
      auFilDesJambes(
        66,
        { tibia: 4 },
        { ecart: 0.31, devant: [0.03, 0.03, 0.03], prise: [0, 0, 1] },
      ),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveRoumainHalteresEnDeficit: () => roumainEnDeficit([-1, 0, 0.35], 0.24, [0.13, 0.12, 0.115]),
  souleveRoumainVitesse: () => ({
    ...CHARNIERES.souleveRoumainHalteres,
    cles: repeter(
      auFilDesJambes(
        58,
        { tibia: 5 },
        { ecart: 0.24, devant: [0.13, 0.12, 0.115], prise: [-1, 0, 0.35] },
      ),
      {
        aller: 1.6,
        retour: 0.45,
        enBas: 0.05,
        enHaut: 0.4,
        paliers: 7,
        effortAller: 'excentrique',
        effortRetour: 'explosif',
      },
    ),
  }),
  souleveRoumainDecale: () =>
    surChaquePose(CHARNIERES.souleveRoumainHalteres, (pose) => ({
      ...pose,
      jambeDroite: APPUI_DE_LA_POINTE,
    })),
  goodMorningElastique: () => ({
    azimut: 62,
    decor: BANDE_SUR_LA_NUQUE,
    cles: repeter(sInclinerAvec(MAINS_AUX_EPAULES, 62, 5), EN_DESCENDANT_D_ABORD),
  }),
  goodMorningHaltere: () => ({
    azimut: 66,
    decor: haltereSur('thorax', [0, 0.265, -0.165]),
    cles: repeter(sInclinerAvec(MAINS_DERRIERE_LA_NUQUE, 62, 6), EN_DESCENDANT_D_ABORD),
  }),
  goodMorningAuxTaquets: () => ({
    porte: 'dos',
    azimut: 62,
    decor: RACK_ET_TAQUETS,
    cles: repeter(seRedresser, DEPUIS_LES_TAQUETS),
  }),
  goodMorningAuxChaines: () => ({
    porte: 'dos',
    azimut: 62,
    decor: [...PORTIQUE, ...CHAINES_DU_RACK],
    cles: repeter(seRedresser, DEPUIS_LES_TAQUETS),
  }),
  goodMorningAssis: () => ({
    porte: 'dos',
    azimut: 62,
    decor: [{ type: 'caisson', lieu: [0, 0.2, -0.06], taille: [0.5, 0.4, 0.42] }],
    cles: repeter(
      (part) =>
        assis({
          penche: melanger(3, 48, part),
          dos: -4,
          tete: melanger(0, -20, part),
          bras: BARRE_SUR_LE_DOS,
          jambe: JAMBES_AU_LARGE,
        }),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  gluteHamRaise: () => ({
    azimut: 72,
    decor: GHD,
    cles: repeter(seRedresserSurLesGenoux, { ...SOULEVER, retour: 2.4, enBas: 0.2 }),
  }),
  extensionLombaireUneJambe: () => ({
    ...CHARNIERES.extensionLombaire,
    cles: repeter(
      (part) => ({
        ...surLeBancALombaires(part),
        jambeDroite: {
          cuisse: [0.06, -0.72, -0.62],
          tibia: [0.03, -0.42, -0.92],
          genou: [0, -0.7, 0.7],
          pointe: [0, -0.9, -0.2],
        },
      }),
      { aller: 1.5, retour: 1.9, enBas: 0.2, enHaut: 0.45 },
    ),
  }),
  extensionLombaireHalteres: () => ({
    ...CHARNIERES.extensionLombaire,
    porte: 'mains',
    cles: repeter(
      (part) => {
        const { bras: _, ...appui } = surLeBancALombaires(part);
        return {
          ...appui,
          bras: {
            main: brasPendants(appui, 0.2),
            coude: [0.5, 0, -1] as Triplet,
            prise: POUCES_DEVANT,
          },
        };
      },
      { aller: 1.5, retour: 1.9, enBas: 0.2, enHaut: 0.45 },
    ),
  }),
  extensionLombaireBancPlat: () => ({
    azimut: 72,
    decor: TENU_PAR_LES_CHEVILLES,
    cles: repeter(bustePendant, { aller: 1.4, retour: 1.9, enBas: 0.2, enHaut: 0.45 }),
  }),
  extensionLombaireBallon: () => ({
    azimut: 72,
    decor: [
      { type: 'boule', lieu: [0, GROS_BALLON, 0.04], rayon: GROS_BALLON },
      tigeSur('thorax', [0, 0.27, -0.15], [0, 0.285, -0.19], 0.15, 'fonte'),
    ],
    cles: repeter(surLeBallonDuVentre, { aller: 1.2, retour: 1.7, enBas: 0.2, enHaut: 0.6 }),
  }),
  soulevePoulies: () => ({
    ...CHARNIERES.souleveHalteres,
    ancre: [0.72, 0.1, 0.06],
  }),
  souleveCadre: () => ({ ...CHARNIERES.souleveHexagonal, porte: undefined, decor: CADRE_CHARGE }),
  souleveLevier: () => ({ ...CHARNIERES.souleveHexagonal, pivot: [0.36, 0.34, -1.05] }),
  souleveValise: () =>
    dUnSeulBras(
      {
        azimut: 46,
        porte: 'mains',
        cles: repeter(
          soulever({
            ...CONVENTIONNEL,
            tibia: [22, 16, 9, 5, 3, 1],
            cuisse: [93, 76, 57, 38, 19, 2],
            barre: [0.225, 0.35, 0.48, 0.6, 0.71],
            devant: [0.05, 0.045, 0.04, 0.035, 0.03, 0.025],
            ecart: 0.38,
            prise: POUCES_DEVANT,
          }),
          SOULEVER,
        ),
      },
      BRAS_DE_BALANCIER,
    ),
  moulin: () => ({ porte: 'mains', azimut: -14, cles: repeter(moulin, EN_DESCENDANT_D_ABORD) }),
  fenteArriereSurelevee: () =>
    unCotePuisLAutre({
      azimut: 64,
      decor: [PETITE_MARCHE],
      cles: repeter(reculerDepuis(MAIN_SUR_LA_HANCHE, MARCHE_DE_FENTE), FENTE),
    }),
  fenteArriereSureleveeBarre: () =>
    unCotePuisLAutre({
      porte: 'dos',
      azimut: 64,
      decor: [PETITE_MARCHE],
      cles: repeter(reculerDepuis(BARRE_SUR_LE_DOS, MARCHE_DE_FENTE), FENTE),
    }),
  fenteBulgareSoutenue: () => ({
    porte: 'mains',
    azimut: 56,
    decor: [BANC_ARRIERE, POTEAU_DE_COTE],
    cles: repeter(
      (part) => ({
        ...enBulgare(BRAS_PENDANTS)(part),
        brasDroit: SUR_LE_POTEAU(melanger(1.2, 1.02, part)),
      }),
      DESCENDRE_D_ABORD,
    ),
  }),
  fenteCroiseeSuspendue: () => ({
    ...DE_FACE,
    azimut: 38,
    cles: repeter(seTenirAuxSangles(croiserEnEquilibre), DESCENDRE_D_ABORD),
  }),
  departDeSprintSuspendu: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0.1, 2.3, -1.3],
    cles: repeter(partirEnSprint, EXPLOSER),
  }),
  fentePasseSousLaCuisse: () => ({ porte: 'jointes', azimut: 46, cles: passerSousLaCuisse() }),
  monteeDeGenouBarreDevant: () => ({
    porte: 'clavicules',
    azimut: 60,
    decor: [MARCHE],
    cles: repeter(monterSurLaMarche(BARRE_DEVANT, leverLeGenou), MONTEE),
  }),
  fenteLateraleBarre: () => ({
    porte: 'dos',
    azimut: 14,
    cles: repeter((part) => ({ ...lateralement(part), bras: BARRE_SUR_LE_DOS }), DESCENDRE_D_ABORD),
  }),
  fentePiedAvantSureleve: () => ({
    porte: 'mains',
    azimut: 64,
    decor: [
      {
        type: 'caisson',
        lieu: [0.12, FENTE_PIED_SURELEVE / 2, 0.38],
        taille: [0.3, FENTE_PIED_SURELEVE, 0.4],
      },
    ],
    cles: repeter(piedAvantSureleve, DESCENDRE_D_ABORD),
  }),
  fenteSauteeBarre: () => avecBarreSurLeDos(CUISSES.fenteSautee),
  fenteTenue: () => ({
    azimut: 62,
    cles: [
      {
        pose: { ...enFente(MAIN_SUR_LA_HANCHE)(0.95) },
        duree: 1,
        pause: 4,
        effort: 'tenue',
      },
    ],
  }),
  fenteDuSprinteur: () => ({ azimut: 66, cles: repeter(surgirDeLaFente, EXPLOSER) }),
  fenteBulgareSuspendue: () => ({
    porte: 'cheville',
    azimut: 64,
    ancre: PIED_DANS_LA_SANGLE,
    cles: repeter(enBulgare(MAIN_SUR_LA_HANCHE), DESCENDRE_D_ABORD),
  }),
  fenteLateraleSuspendue: () => ({
    ...DE_FACE,
    azimut: 18,
    cles: repeter(pasDeCoteAuxSangles, DESCENDRE_D_ABORD),
  }),
  fenteMarcheeEnTournant: () => ({ azimut: 42, cles: marcherEnTournant() }),
  squatAGenoux: () => ({
    porte: 'dos',
    azimut: 62,
    cles: repeter(sAsseoirSurLesTalons, DESCENDRE_D_ABORD),
  }),
  hackSquatInverse: () => ({
    azimut: 122,
    decor: COUSSIN_DE_FACE,
    cles: repeter(FACE_AU_COUSSIN, DESCENDRE_D_ABORD),
  }),
  hackSquatBarre: () => ({
    porte: 'mains',
    azimut: 118,
    cles: repeter(barreDansLeDos, DESCENDRE_D_ABORD),
  }),
  squatCeinture: () => ({
    azimut: 56,
    decor: MACHINE_A_CEINTURE,
    cles: repeter(accroupiCeinture, DESCENDRE_D_ABORD),
  }),
  squatLesteSurBancs: () =>
    surEleve(
      {
        azimut: 40,
        cles: squat({
          ...SANS_CHARGE,
          bras: { bras: [1, -0.05, 0.1], avant: [1, 0, 0.12], paume: [1, 0, 0.1] },
          ecart: 0.27,
          ouverture: 26,
          aplomb: 0.03,
        }),
      },
      HAUTEUR_DES_BANCS,
      {
        decor: [
          ...[-0.3, 0.3].map(
            (x): Decor => ({
              type: 'banc',
              de: [x, HAUTEUR_DES_BANCS - 0.045, -0.42],
              a: [x, HAUTEUR_DES_BANCS - 0.045, 0.5],
              largeur: 0.26,
            }),
          ),
          ...POIDS_A_LA_CEINTURE,
        ],
      },
    ),
  squatPiedsDevant: () => ({
    porte: 'dos',
    azimut: 64,
    cles: repeter(adosseALaBarre, DESCENDRE_D_ABORD),
  }),
  squatHalteresAuDessus: () => ({
    porte: 'mains',
    azimut: 48,
    cles: squat({
      bras: HALTERES_AU_ZENITH,
      charge: [0.76, -0.02],
      tibia: [3, 39],
      cuisse: [4, 100],
      ecart: 0.22,
      regard: 0.7,
    }),
  }),
  squatUnBrasAuDessus: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 46,
        cles: squat({
          bras: AU_ZENITH_D_UN_BRAS,
          charge: [0.6, -0.01],
          tibia: [3, 39],
          cuisse: [4, 100],
          ecart: 0.22,
          regard: 0.7,
        }),
      },
      { bras: [0.95, -0.25, 0.35], avant: [0.9, -0.05, 0.5], paume: [1, 0, 0.4] },
    ),
  squatTalonsSureleves: () => talonsSureleves(CUISSES.squatChargesAuxEpaules),
  squatMachineCouchee: () => ({
    azimut: 72,
    decor: CHARIOT_COUCHE,
    cles: repeter(surLeChariotCouche, DESCENDRE_D_ABORD),
  }),
  squatSissyMachine: () => ({
    azimut: 66,
    decor: POSTE_DE_SISSY,
    cles: repeter(sissyAssis(BRAS_CROISES), DESCENDRE_D_ABORD),
  }),
  squatSissyGobelet: () => ({
    porte: 'jointes',
    azimut: 66,
    decor: POSTE_DE_SISSY,
    cles: repeter(sissyAssis(CONTRE_LA_POITRINE), DESCENDRE_D_ABORD),
  }),
  squatPendule: () => ({
    azimut: 66,
    decor: [
      { type: 'chariot' },
      { type: 'plateau', incline: 0 },
      ...[-1, 1].map(
        (cote): Decor => ({
          type: 'tige',
          de: [cote * 0.36, PENDULE[1], -0.95],
          a: { os: 'bassin', ecart: [cote * 0.3, 0.2, -0.25], tourne: true },
          rayon: 0.026,
          matiere: 'fonte',
        }),
      ),
      poteau(-0.36, -0.95, 1.98),
      poteau(0.36, -0.95, 1.98),
    ],
    cles: repeter(basculerAvecLePendule, DESCENDRE_D_ABORD),
  }),
  pistoletAssiste: () => ({
    azimut: -52,
    decor: [poteau(0.42, 0.36)],
    cles: repeter(pistoletAuPoteau, DESCENDRE_D_ABORD),
  }),
  pistoletBarre: () => ({
    porte: 'dos',
    azimut: 62,
    cles: repeter(surUneJambe(BARRE_SUR_LE_DOS, [0.22, -0.13], 0.045), DESCENDRE_D_ABORD),
  }),
  squatGobeletEnfonce: () => ({ porte: 'jointes', azimut: 30, cles: ouvrirLesHanches() }),
  monteeUneJambe: () => ({
    azimut: 62,
    decor: [MARCHE, ...BANDE_AU_DESSUS_DE_LA_CAISSE],
    cles: repeter(monterSansLAutreJambe, MONTEE),
  }),
  descenteDeMarche: () => ({
    azimut: 34,
    decor: [CAISSE_D_UN_COTE],
    cles: repeter(descendreDeCote, { ...DESCENDRE_D_ABORD, aller: 2.4 }),
  }),
  descenteEnEquilibre: () => ({
    azimut: 60,
    decor: [SOUS_LE_PIED_D_APPUI],
    cles: repeter(descendreDevant, { ...DESCENDRE_D_ABORD, aller: 2.2, enHaut: 0.9 }),
  }),
  pressePiedsSousLaBarre: () => ({
    azimut: 66,
    decor: BARRE_SOUS_LES_PIEDS,
    cles: repeter(pousserAuPlafond, { aller: 1.2, retour: 1.8, enHaut: 0.25, enBas: 0.3 }),
  }),
  squatPuisMollets: () => ({ azimut: 56, cles: squatPuisPointes() }),
  squatEtDisque: () => ({
    porte: 'dos',
    azimut: 22,
    decor: [
      {
        type: 'tige',
        de: { os: 'objet', ecart: [0, -DISQUE_AU_SOL / 2, 0] },
        a: { os: 'objet', ecart: [0, DISQUE_AU_SOL / 2, 0] },
        rayon: 0.2,
        matiere: 'fonte',
      },
    ],
    cles: squatEtDisque(),
  }),
  squatElastique: () => ({
    porte: 'mains',
    azimut: 46,
    sousLesPieds: true,
    cles: squat({
      ...SANS_CHARGE,
      bras: surLeBuste([0.25, 1.47, 0.11], [0.5, -1, 0.3], PRONATION),
      charge: [0.2, 0.06],
    }),
  }),
  squatSauteBarre: () => avecBarreSurLeDos(JAMBES.squatSaute),
  squatSauteSuspendu: () => ({ ...DE_FACE, azimut: 62, cles: sauterAuxSangles() }),
  squatRowingSuspendu: () => ({
    ...DE_FACE,
    azimut: 66,
    cles: repeter(tirerEnSeRelevant, {
      aller: 1.4,
      retour: 1.9,
      enHaut: 0.35,
      enBas: 0.2,
      paliers: 7,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    }),
  }),
});

function haltereAuSol(x: number, z: number): Decor[] {
  return [
    { type: 'tige', de: [x, 0.06, z - 0.09], a: [x, 0.06, z + 0.09], rayon: 0.015 },
    ...[-0.12, 0.12].map(
      (ecart): Decor => ({
        type: 'tige',
        de: [x, 0.06, z + ecart - 0.045],
        a: [x, 0.06, z + ecart + 0.045],
        rayon: 0.06,
        matiere: 'fonte',
      }),
    ),
  ];
}
