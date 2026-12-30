import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  Repetition,
  EN_DEGRES,
  jalonner,
  melanger,
  repeter,
  resoudre,
  selon,
  surLesPieds,
} from './appuis';
import { TOUR, auFilDuTour, surUnCycle } from './cardio';
import { PAUMES_FACE_A_FACE, POUCES_DEVANT, PRONATION, SUPINATION, lEpaule } from './membres';
import {
  LE_LONG,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  chaise,
  debout,
  mur,
  poteau,
  surLeBuste,
  mainOuverteSurLeBuste,
} from './postures';
import { enMiroir } from './variantes';

const TEMPO_LENT: Repetition = {
  aller: 1.8,
  retour: 1.8,
  enHaut: 0.8,
  enBas: 0.4,
  effortAller: 'passage',
  effortRetour: 'passage',
};

const SUR_LA_JAMBE_DROITE: Pick<Pose, 'bassin' | 'jambeDroite'> = {
  bassin: [-0.03, 0.908, 0],
  jambeDroite: { pied: [0.09, 0, 0.0], ouverture: 6, genou: [0.1, 0, 1] },
};
const APPUI_A_DROITE = { x: -0.62, z: 0.16 };
const MAIN_AU_POTEAU: Bras = {
  main: [-APPUI_A_DROITE.x - 0.035, 1.16, APPUI_A_DROITE.z],
  coude: [0.3, -1, -0.4],
  prise: [0, 1, 0],
};
const JAMBE_EN_VUE = ['jambeG', 'orteilsG', 'orteilsD'];

const cerclerLaCheville = (phase: number): Pose => {
  const angle = phase * TOUR;
  return debout({
    ...SUR_LA_JAMBE_DROITE,
    bras: MAIN_SUR_LA_HANCHE,
    brasDroit: MAIN_AU_POTEAU,
    jambe: {
      cuisse: [0.14, -1, 0.62],
      tibia: [0.03, -1, 0.08],
      genou: [0.05, 0, 1],
      pointe: [0.12 + 0.42 * Math.sin(angle), -0.22 + 0.5 * Math.cos(angle), 1],
    },
  });
};

const HAUTEUR_D_EPAULE = 0.04;
const cerclerLesBras = (phase: number): Pose => {
  const angle = phase * TOUR;
  const vers: Triplet = [1, HAUTEUR_D_EPAULE + 0.25 * Math.cos(angle), 0.25 * Math.sin(angle)];
  return debout({ bras: { bras: vers, avant: vers, tendue: true, prise: POUCES_DEVANT } });
};

const balancerLaJambe = (part: number): Pose => {
  const angle = melanger(-26, 66, part) / EN_DEGRES;
  const vers: Triplet = [0.05, -Math.cos(angle), Math.sin(angle)];
  return debout({
    ...SUR_LA_JAMBE_DROITE,
    roulis: selon(part, 1, 5, 2),
    penche: melanger(9, -5, part),
    dos: melanger(-5, 3, part),
    tete: melanger(-4, 2, part),
    bras: MAIN_SUR_LA_HANCHE,
    brasDroit: { main: [0.5, 0.9, 0.06], coude: [0.4, 0, -1], prise: POUCES_DEVANT },
    jambe: {
      cuisse: vers,
      tibia: [0.05, vers[1], vers[2] - selon(part, 0.05, 0.36, 0.2, 0.04)],
      genou: [0.05, Math.sin(angle), Math.cos(angle)],
      pointe: [0.08, selon(part, -0.75, -0.1, 0.2, 0.62), 1],
    },
  });
};

const pousserLeCiel = (part: number): Pose =>
  debout({
    dos: melanger(0, -6, part),
    tete: melanger(0, -4, part),
    haussement: melanger(0, 4, part),
    bras: {
      main: [melanger(0.1, 0.095, part), melanger(1.8, 2.075, part), melanger(0.07, 0, part)],
      coude: [1, -0.1, 0.2],
      paume: [-1, 0, 0],
    },
    jambe: { pied: [0.1, 0, -0.02], ouverture: 8, genou: [0.2, 0, 1] },
  });

interface Tour {
  ecart: (part: number) => number;
  angles: [depart: number, arrivee: number];
  prise: Triplet;
}

// WHY: bras tendus et mains écartées, chaque main décrit un cercle dont le centre est l'épaule. Son
// rayon se déduit de l'écart des mains : plus la prise est large, plus le cercle est petit.
export const passerPardessus =
  ({ ecart, angles, prise }: Tour) =>
  (part: number): Pose => {
    const angle = melanger(angles[0], angles[1], part) / EN_DEGRES;
    const [epauleX, epauleY, epauleZ] = lEpaule(debout(), -Math.cos(angle));
    const rayon = Math.sqrt(0.585 ** 2 - (ecart(part) - epauleX) ** 2);
    return debout({
      omoplates: -8 * Math.max(0, Math.sin(-angle)),
      tete: melanger(0, 6, Math.max(0, -Math.sin(angle))),
      bras: {
        main: [ecart(part), epauleY - rayon * Math.cos(angle), epauleZ + rayon * Math.sin(angle)],
        coude: [0.2, -0.4, -1],
        prise,
      },
    });
  };
export const ENTRE_LES_MAINS = (
  rayon: number,
  matiere: 'bois' | 'caoutchouc',
  depasse = 0,
): Decor => ({
  type: 'tige',
  de: { os: 'mainG', ecart: [depasse, 0, 0] },
  a: { os: 'mainD', ecart: [-depasse, 0, 0] },
  rayon,
  matiere,
});

const cerclerLaHanche = (phase: number): Pose => {
  const angle = phase * TOUR;
  const ouvert = (38 - 38 * Math.cos(angle)) / EN_DEGRES;
  const leve = (-16 + 17 * Math.sin(angle + 0.5)) / EN_DEGRES;
  return debout({
    ...SUR_LA_JAMBE_DROITE,
    roulis: 3 * Math.sin(ouvert),
    bras: MAIN_SUR_LA_HANCHE,
    brasDroit: MAIN_AU_POTEAU,
    jambe: {
      cuisse: [
        0.05 + Math.sin(ouvert) * Math.cos(leve),
        Math.sin(leve),
        Math.cos(ouvert) * Math.cos(leve),
      ],
      tibia: [0.02, -1, -0.12],
      genou: [Math.sin(ouvert), 0.3, Math.cos(ouvert)],
      pointe: [0.05 + 0.8 * Math.sin(ouvert), -0.35, 0.3 + Math.cos(ouvert)],
    },
  });
};

const PIED_DEVANT = 0.42;
const PIED_DERRIERE: Jambe = { pied: [0.1, 0, -0.66], talon: 58, genou: [0.05, -1, 0.3] };
const enGrandeFente = (penche: number, reste: Partial<Pose>): Pose => ({
  bassin: [0, 0.44, -0.03],
  penche,
  bras: { main: [0.14, 0.56, 0.32], coude: [1, 0.1, -0.4], paume: [-0.3, -0.2, 1] },
  jambe: { pied: [0.14, 0, PIED_DEVANT], ouverture: 4, genou: [0.1, 0.4, 1] },
  jambeDroite: PIED_DERRIERE,
  ...reste,
});
const FENTE_BUSTE_DROIT = enGrandeFente(4, { tete: 0 });
const MAINS_DE_PART_ET_D_AUTRE: Partial<Pose> = {
  bras: { main: [0.3, 0.05, 0.42], coude: [1, 0.2, -0.6], paume: [0, -0.1, 1] },
  brasDroit: { main: [0.12, 0.05, 0.46], coude: [1, 0.2, -0.6], paume: [0, -0.1, 1] },
};
const COUDE_AU_PIED = enGrandeFente(94, {
  dos: 18,
  tete: -22,
  bras: { main: [0.0, 0.05, 0.62], coude: [0.3, -1, -0.5], paume: [-0.4, 0, 1] },
  brasDroit: { main: [0.24, 0.05, 0.5], coude: [1, 0.2, -0.6], paume: [0, -0.1, 1] },
});
const PASSAGE_MAINS_AU_SOL = enGrandeFente(74, {
  bassin: [0, 0.48, -0.05],
  dos: 20,
  tete: -14,
  ...MAINS_DE_PART_ET_D_AUTRE,
});
const JAMBE_AVANT_TENDUE = enGrandeFente(88, {
  bassin: [0, 0.665, -0.18],
  dos: 34,
  tete: 6,
  ...MAINS_DE_PART_ET_D_AUTRE,
  jambe: { pied: [0.14, 0, PIED_DEVANT], ouverture: 4, talon: -26, genou: [0.05, 1, 0.3] },
  jambeDroite: { pied: [0.1, 0, -0.62], talon: 40, genou: [0.05, 0, 1] },
});

const ANCRE_AU_SOL: Triplet = [0.11, 0.05, -1.35];
const avancerLeGenou = (part: number): Pose => ({
  bassin: [0, melanger(0.68, 0.61, part), melanger(-0.1, 0.12, part)],
  penche: melanger(20, 26, part),
  tete: melanger(-4, 0, part),
  bras: {
    main: [0.14, melanger(0.64, 0.6, part), melanger(0.2, 0.38, part)],
    coude: [1, 0.1, -0.4],
    paume: [-0.4, -0.2, 1],
  },
  jambe: { pied: [0.12, 0, 0.28], ouverture: 2, genou: [0.05, 0, 1] },
  jambeDroite: { pied: [0.12, 0, -0.56], talon: melanger(38, 56, part), genou: [0.05, -0.4, 1] },
});
const BANDE_SUR_LA_CHEVILLE: Decor[] = [
  ...([-0.05, 0.05] as const).map(
    (cote): Decor => ({
      type: 'tige',
      de: { os: 'piedG', ecart: [cote, 0.0, 0.035] },
      a: ANCRE_AU_SOL,
      rayon: 0.008,
      matiere: 'caoutchouc',
    }),
  ),
  {
    type: 'tige',
    de: { os: 'piedG', ecart: [-0.05, 0.0, 0.035] },
    a: { os: 'piedG', ecart: [0.05, 0.0, 0.035] },
    rayon: 0.008,
    matiere: 'caoutchouc',
  },
  { type: 'caisson', lieu: [0.11, 0.05, -1.4], taille: [0.2, 0.1, 0.1], matiere: 'fonte' },
];

const LES_ORTEILS: [number, number] = [0.055, 0.2];
const JAMBES_ECARTEES = { ecart: 0.17, ouverture: 16 };
const deLAccroupiDebout = (part: number): Pose => {
  const jambes = surLesPieds({
    ...JAMBES_ECARTEES,
    tibia: selon(part, 33, 24, 10, 2),
    cuisse: selon(part, 116, 96, 62, 34),
  });
  const appui: Pose = {
    ...jambes,
    dos: selon(part, 4, 22, 34, 42),
    tete: selon(part, -26, -14, 0, 10),
    bras: {
      main: [0.17, LES_ORTEILS[0], LES_ORTEILS[1]],
      coude: selon(part, 0, 1) > 0.5 ? [0.6, 0, -1] : [0.6, 0, -1],
      prise: [-1, 0, 0.3],
    },
  };
  const penche = resoudre(
    (degres) => {
      const [x, y, z] = lEpaule({ ...appui, penche: degres });
      return Math.hypot(x - 0.17, y - LES_ORTEILS[0], z - LES_ORTEILS[1]) - 0.588;
    },
    0,
    130,
  );
  return { ...appui, penche };
};

const AUTOUR_DE_LA_TETE = auFilDuTour([
  [0, 0, 1.48, 0.32, 0.6, -1, 0.1],
  [0.14, 0.2, 1.54, 0.24, 0.8, -0.6, 0.2],
  [0.27, 0.32, 1.6, 0.05, 0.9, 0, 0.4],
  [0.39, 0.25, 1.62, -0.18, 0.9, 0.5, 0.5],
  [0.5, 0, 1.62, -0.24, 0.9, 0.6, 0.5],
  [0.61, -0.25, 1.62, -0.18, 0.9, 0.5, 0.5],
  [0.73, -0.32, 1.6, 0.05, 0.9, 0, 0.4],
  [0.86, -0.2, 1.54, 0.24, 0.8, -0.6, 0.2],
]);

// WHY: la charge fait le tour du crâne, les mains la suivent. Quand elle est sur un côté, un avant-bras
// passe devant le visage et l'autre derrière la nuque : les deux coudes ne montent donc pas ensemble.
const auHalo =
  (ecart: number, reste: Partial<Pose> = {}) =>
  (phase: number): Pose => {
    const [x, y, z, large, haut, avant] = AUTOUR_DE_LA_TETE(phase);
    const recul = Math.max(0, Math.cos(phase * TOUR + Math.PI));
    return debout({
      ...reste,
      tete: 8 * recul,
      bras: { main: [x + ecart, y, z], coude: [large, haut, avant], pronation: 90 },
      brasDroit: { main: [-x + ecart, y, z], coude: [large, haut, avant], pronation: 90 },
    });
  };
const dansLesDeuxSens = (chemin: (phase: number) => Pose): Cle[] => [
  ...surUnCycle(chemin, 3.8, 16),
  ...surUnCycle((phase) => chemin(1 - phase), 3.8, 16),
];

const PETIT_PAS = 0.15;
const TALON_HAUT = 46;
const POINTE_LEVEE = -24;
const marcherSur = (pointes: number, phase: number): Pose => {
  const talon = melanger(POINTE_LEVEE, TALON_HAUT, pointes);
  const pied = (decalage: number): Jambe => {
    const lieu = (phase + decalage) % 1;
    const enLAir = lieu > 0.5;
    const part = enLAir ? (lieu - 0.5) * 2 : lieu * 2;
    const z = enLAir
      ? melanger(-PETIT_PAS, PETIT_PAS, part)
      : melanger(PETIT_PAS, -PETIT_PAS, part);
    return {
      pied: [0.1, enLAir ? 0.05 * Math.sin(part * Math.PI) : 0, z],
      talon,
      ouverture: 4,
      genou: [0.05, 0, 1],
    };
  };
  const balance = 0.2 * Math.cos(phase * TOUR);
  const bras = (sens: 1 | -1): Bras => ({
    bras: [0.2, -1, -sens * balance],
    avant: [0.08, -1, 0.25 - sens * balance],
    prise: [0, 0, 1],
    vide: true,
  });
  return debout({
    bassin: [0.02 * Math.sin(phase * TOUR), selon(pointes, 0.905, 0.9, 0.985), 0],
    torsion: -4 * Math.cos(phase * TOUR),
    bras: bras(1),
    brasDroit: bras(-1),
    jambe: pied(0),
    jambeDroite: pied(0.5),
  });
};
const FOULEES = 6;
const surLesPointesPuisLesTalons = (phase: number): Pose =>
  marcherSur(selon(phase, 0.5, 1, 1, 1, 1, 0.5, 0, 0, 0, 0, 0.5), (phase * FOULEES) % 1);

const MUR_DU_TEST = 0.49;
const GENOU_AU_SOL: [haut: number, devant: number] = [0.066, -0.19];
const toucherLeMur = (part: number): Pose => {
  const avance = melanger(-0.11, 0.015, part);
  const versLeGenou = GENOU_AU_SOL[1] - avance;
  const haut = Math.sqrt(0.4137 ** 2 - versLeGenou ** 2);
  return {
    bassin: [0, GENOU_AU_SOL[0] + haut, avance],
    penche: melanger(4, 8, part),
    tete: melanger(8, 14, part),
    bras: { main: [0.2, 1.06, MUR_DU_TEST - 0.06], coude: [1, -0.6, -0.3], paume: [0, 1, 0.12] },
    jambe: { pied: [0.12, 0, 0.16], ouverture: 0, genou: [0, 0.5, 1] },
    jambeDroite: {
      cuisse: [0.02, -haut, versLeGenou],
      tibia: [0, 0.2, -1],
      genou: [0, 0, 1],
      pointe: [0, -1, 0.1],
    },
  };
};

const GLISSER_SUR_LE_TALON = { devant: 0.34, derriere: -0.02 };
const JAMBE_AU_TALON: Jambe = {
  pied: [0.11, 0, GLISSER_SUR_LE_TALON.devant],
  talon: -24,
  genou: [0.05, 0.4, 1],
};
const JAMBE_D_APPUI: Jambe = {
  pied: [0.11, 0, GLISSER_SUR_LE_TALON.derriere],
  ouverture: 6,
  genou: [0.1, 0, 1],
};
const PIEDS_JOINTS = debout({
  bras: { main: [0.26, 1.42, 0.52], coude: [0.6, -1, 0], paume: [0, 0.4, 1] },
});
const balayer = (part: number): Pose => {
  const penche = selon(part, 12, 78, 98, 78, 14);
  const devant = selon(part, 0.18, -0.12, 0.2, 0.56, 0.5);
  const appui: Pose = {
    bassin: [
      0,
      selon(part, 0.86, 0.74, 0.7, 0.74, 0.865),
      selon(part, 0.06, -0.14, -0.2, -0.14, 0.08),
    ],
    penche,
    dos: selon(part, 0, 6, 18, 6, 0),
    tete: -penche * 0.12,
    bras: LE_LONG,
    jambe: JAMBE_AU_TALON,
    jambeDroite: JAMBE_D_APPUI,
  };
  const [x, y, z] = lEpaule(appui);
  const longueur = selon(part, 0.5, 0.505, 0.505, 0.505, 0.5);
  const avance = selon(part, devant - z, -0.2, 0, 0.26, 0.5);
  const lateral = 0.27 - x;
  const chute = Math.sqrt(
    Math.max(0, longueur ** 2 - Math.min(0.49, Math.abs(avance)) ** 2 - lateral ** 2),
  );
  return {
    ...appui,
    bras: {
      main: [0.27, Math.max(0.07, y - chute), z + avance],
      coude: [0.6, 0, -1],
      paume: [0, -0.35, 1],
    },
  };
};

const MAINS_SUR_LES_CUISSES: Bras = {
  main: [0.15, 0.6, 0.27],
  coude: [1, 0, -0.4],
  paume: [-0.2, -0.2, 1],
};
const rentrerLeMenton = (part: number): Pose =>
  assis({ bassin: [0, 0.53, 0], menton: melanger(17, -13, part), bras: MAINS_SUR_LES_CUISSES });

const MAINS_AUX_HANCHES_ASSIS: Bras = {
  main: [0.2, 0.99, 0.02],
  coude: [1, 0, -0.5],
  avecLeBuste: true,
  paume: [-0.5, -0.5, 0.6],
};
const basculerLeBassin = (part: number): Pose => ({
  ...assis({ bras: MAINS_AUX_HANCHES_ASSIS }),
  bassin: [0, melanger(0.532, 0.522, part), melanger(0.06, 0.075, part)],
  penche: melanger(15, -18, part),
  dos: melanger(-22, 25, part),
  tete: melanger(4, -5, part),
});

const serrerLesOmoplates = (part: number): Pose =>
  assis({
    bassin: [0, 0.53, 0],
    dos: melanger(4, -4, part),
    omoplates: melanger(10, -24, part),
    haussement: melanger(1, -5, part),
    bras: {
      bras: [0.22, -1, melanger(0.14, -0.2, part)],
      avant: [0.0, -1, melanger(0.7, 0.45, part)],
      prise: [0, 0, 1],
      vide: true,
    },
  });

const MAINS_A_LA_NUQUE = mainOuverteSurLeBuste([0.2, 1.635, -0.06], [1, -0.35, 0.05], 10);
const ouvrirLaPoitrine = (part: number): Pose =>
  assis({
    bassin: [0, 0.53, 0.02],
    penche: melanger(2, -6, part),
    dos: melanger(8, -26, part),
    tete: melanger(6, -8, part),
    omoplates: melanger(4, -10, part),
    bras: MAINS_A_LA_NUQUE,
  });

const BRAS_ECARTES: Bras = {
  bras: [0.6, -1, 0.1],
  avant: [0.5, -0.9, 0.5],
  tendue: true,
  prise: POUCES_DEVANT,
};
const tenirSurUnPied = (phase: number): Pose => {
  const angle = phase * TOUR;
  const vacille = Math.sin(angle) * 0.7 + Math.sin(2 * angle + 1) * 0.3;
  return debout({
    bassin: [-0.055 + 0.006 * vacille, 0.9, 0.004 * Math.cos(angle)],
    roulis: 1.4 * vacille,
    flanc: -1.8 * vacille,
    penche: 1.2 * Math.cos(angle),
    bras: { ...BRAS_ECARTES, bras: [0.6 + 0.06 * vacille, -1, 0.1] },
    brasDroit: { ...BRAS_ECARTES, bras: [0.6 - 0.06 * vacille, -1, 0.1] },
    jambe: { cuisse: [0.1, -0.62, 0.8], tibia: [0.02, -1, -0.35], genou: [0.05, 0, 1] },
    jambeDroite: {
      pied: [0.065, 0, 0.0],
      ouverture: 4,
      genou: [0.05, 0, 1],
      versant: 1.6 * vacille,
    },
  });
};

const DEMI_APPUI: Jambe = { pied: [0.065, 0, 0], ouverture: 4, genou: [0.05, 0, 1] };
const AU_CENTRE: Pose = debout({
  bassin: [-0.055, 0.9, 0],
  bras: MAIN_SUR_LA_HANCHE,
  jambe: { pied: [0.11, 0.09, 0.02], genou: [0.05, 0, 1], talon: 6 },
  jambeDroite: DEMI_APPUI,
});
const porterLePied = (
  pied: Triplet,
  bassin: Triplet,
  jambe: Partial<Jambe>,
  reste: Partial<Pose> = {},
): Pose => ({
  ...AU_CENTRE,
  bassin,
  jambe: { pied, genou: [0.05, 0, 1], ...jambe },
  ...reste,
});
const PORTEES: Pose[] = [
  porterLePied([0.1, 0.035, 0.5], [-0.05, 0.8, -0.09], { talon: -8 }, { penche: 12 }),
  porterLePied([0.62, 0.035, 0.02], [-0.03, 0.8, -0.05], { talon: 0 }, { penche: 12 }),
  porterLePied([0.12, 0.03, -0.58], [-0.05, 0.8, -0.03], { talon: 34 }, { penche: 24, dos: -4 }),
];

const embrasserLeGenou = (part: number): Pose => {
  const angle = melanger(20, 124, part) / EN_DEGRES;
  const cuisse: Triplet = [0.02, -Math.cos(angle), Math.sin(angle)];
  const bassin: Triplet = [-0.045, 0.905, 0];
  const genou = [0.094 - 0.045, bassin[1] + 0.4137 * cuisse[1], 0.4137 * cuisse[2]];
  const sousLeGenou: Triplet = [
    0,
    genou[1] - selon(part, 0.02, 0.05, 0.08),
    genou[2] + selon(part, 0.1, 0.09, 0.05),
  ];
  return debout({
    bassin,
    dos: melanger(0, 4, part),
    bras: {
      main: [genou[0] + 0.05, sousLeGenou[1], sousLeGenou[2]],
      coude: [1, -0.3, -0.5],
      paume: [-1, 0.1, -0.1],
      pouce: [0, 1, 0],
    },
    brasDroit: {
      main: [-genou[0] + 0.05, sousLeGenou[1] - 0.05, sousLeGenou[2]],
      coude: [1, -0.3, -0.5],
      paume: [-1, 0.1, -0.1],
      pouce: [0, 1, 0],
    },
    jambe: {
      cuisse,
      tibia: [0, -1, melanger(-0.5, -0.12, part)],
      genou: [0.03, 0.2, 1],
      pointe: [0.05, -0.2, 1],
    },
    jambeDroite: { pied: [0.065, 0, 0], ouverture: 4, genou: [0.05, 0, 1] },
  });
};
const PAS_VERS_L_AVANT: Pose = debout({
  bassin: [0, 0.878, 0.02],
  bras: { bras: [0.2, -1, -0.15], avant: [0.05, -1, 0.35], prise: [0, 0, 1], vide: true },
  jambe: { pied: [0.09, 0, 0.2], talon: -6, genou: [0.05, 0, 1] },
  jambeDroite: { pied: [0.09, 0, -0.24], talon: 26, genou: [0.05, 0, 1] },
});
const enEtreignantLesGenoux = (): Cle[] =>
  [(pose: Pose) => pose, enMiroir].flatMap<Cle>((cote) => [
    { duree: 0.5, pose: cote(enMiroir(PAS_VERS_L_AVANT)), effort: 'passage' },
    { duree: 0.5, pose: cote(embrasserLeGenou(0)), suite: true, effort: 'passage' },
    {
      duree: 0.7,
      pause: 1,
      pose: cote(embrasserLeGenou(1)),
      par: jalonner(embrasserLeGenou, 3).map((jalon) => ({ ...jalon, pose: cote(jalon.pose) })),
      effort: 'concentrique',
    },
    { duree: 0.5, pose: cote(embrasserLeGenou(0)), effort: 'passage' },
  ]);

export const MOBILITE_DEBOUT = differer({
  cerclesDeCheville: () => ({
    azimut: 34,
    cadre: JAMBE_EN_VUE,
    continu: true,
    decor: [poteau(APPUI_A_DROITE.x, APPUI_A_DROITE.z)],
    cles: surUnCycle(cerclerLaCheville, 2.4),
  }),
  cerclesDeBras: () => ({ azimut: 24, continu: true, cles: surUnCycle(cerclerLesBras, 1.5) }),
  balancementDeJambe: () => ({
    azimut: 72,
    decor: chaise(-0.5, 0.26, 'arriere'),
    cles: repeter(balancerLaJambe, {
      aller: 0.75,
      retour: 0.75,
      enHaut: 0,
      enBas: 0,
      effortAller: 'passage',
      effortRetour: 'passage',
    }),
  }),
  etirementBrasAuCiel: () => ({
    azimut: 28,
    cles: repeter(pousserLeCiel, { ...TEMPO_LENT, enHaut: 3 }),
  }),
  tourDuMondeAuBaton: () => ({
    azimut: 118,
    decor: [ENTRE_LES_MAINS(0.014, 'bois', 0.16)],
    cles: repeter(passerPardessus({ ecart: () => 0.62, angles: [-14, -148], prise: SUPINATION }), {
      ...TEMPO_LENT,
      aller: 2.6,
      retour: 2.6,
    }),
  }),
  passagesDEpaulesElastique: () => ({
    azimut: 52,
    decor: [ENTRE_LES_MAINS(0.007, 'caoutchouc')],
    cles: repeter(
      passerPardessus({
        ecart: (part) => selon(part, 0.6, 0.64, 0.7, 0.72, 0.66),
        angles: [16, 318],
        prise: PRONATION,
      }),
      { ...TEMPO_LENT, aller: 3, retour: 3, paliers: 11 },
    ),
  }),
  cerclesDeHanche: () => ({
    azimut: 24,
    continu: true,
    decor: [poteau(APPUI_A_DROITE.x, APPUI_A_DROITE.z)],
    cles: surUnCycle(cerclerLaHanche, 3.6),
  }),
  meilleurEtirementDuMonde: () => ({
    azimut: 58,
    cles: [
      { duree: 1.6, pause: 2, pose: FENTE_BUSTE_DROIT, effort: 'passage' },
      {
        duree: 1.8,
        pause: 2,
        pose: COUDE_AU_PIED,
        par: [{ part: 0.55, pose: PASSAGE_MAINS_AU_SOL }],
        effort: 'passage',
      },
      {
        duree: 1.8,
        pause: 2,
        pose: JAMBE_AVANT_TENDUE,
        par: [{ part: 0.4, pose: PASSAGE_MAINS_AU_SOL }],
        effort: 'passage',
      },
      { duree: 1, pose: PASSAGE_MAINS_AU_SOL, effort: 'passage' },
    ],
  }),
  chevilleALaBande: () => ({
    azimut: 72,
    decor: BANDE_SUR_LA_CHEVILLE,
    cles: repeter(avancerLeGenou, { ...TEMPO_LENT, enHaut: 1.4 }),
  }),
  accroupiMainsAuxPieds: () => ({
    azimut: 62,
    cles: repeter(deLAccroupiDebout, { ...TEMPO_LENT, aller: 2, retour: 2, enBas: 1.4 }),
  }),
  haloHaltere: () => ({
    porte: 'jointes',
    azimut: 30,
    continu: true,
    cles: dansLesDeuxSens(auHalo(0.055)),
  }),
  haloKettlebell: () => ({
    porte: 'jointes',
    azimut: 30,
    continu: true,
    cles: dansLesDeuxSens(auHalo(0.055, { bascule: 180 })),
  }),
  marchePointesEtTalons: () => ({
    azimut: 58,
    continu: true,
    cles: surUnCycle(surLesPointesPuisLesTalons, FOULEES, FOULEES * 12),
  }),
  testGenouAuMur: () => ({
    azimut: 98,
    decor: [mur(MUR_DU_TEST)],
    cles: repeter(toucherLeMur, { ...TEMPO_LENT, enHaut: 1.2 }),
  }),
  balayageDesIschios: () => ({
    azimut: 62,
    cles: [balayer, (part: number) => enMiroir(balayer(part))].flatMap<Cle>((cote) => [
      { duree: 0.7, pose: PIEDS_JOINTS, effort: 'passage' },
      { duree: 0.6, pose: cote(0), effort: 'passage' },
      { duree: 2.6, pose: cote(1), par: jalonner(cote, 9), effort: 'concentrique', pause: 0.1 },
    ]),
  }),
  rentreDuMenton: () => ({
    azimut: 82,
    cadre: ['sommet', 'bassin'],
    decor: chaise(0, -0.02),
    cles: repeter(rentrerLeMenton, { ...TEMPO_LENT, aller: 1.4, enHaut: 3 }),
  }),
  basculeDuBassinAssis: () => ({
    azimut: 76,
    decor: chaise(0, -0.08),
    cles: repeter(basculerLeBassin, { ...TEMPO_LENT, enBas: 0.8 }),
  }),
  retractionDesOmoplatesAssis: () => ({
    azimut: 156,
    decor: [TABOURET],
    cles: repeter(serrerLesOmoplates, { ...TEMPO_LENT, aller: 1.2, enHaut: 3 }),
  }),
  extensionThoraciqueAssise: () => ({
    azimut: 72,
    decor: chaise(0, -0.03),
    cles: repeter(ouvrirLaPoitrine, { ...TEMPO_LENT, enHaut: 1 }),
  }),
  equilibreSurUneJambe: () => ({
    azimut: 40,
    continu: true,
    decor: [
      { type: 'caisson', lieu: [-0.95, 0.95, 0], taille: [0.06, 1.9, 1.2], matiere: 'pierre' },
    ],
    cles: surUnCycle(tenirSurUnPied, 5, 14),
  }),
  equilibreEtPortee: () => ({
    azimut: 38,
    cles: PORTEES.flatMap<Cle>((portee) => [
      { duree: 1.2, pause: 0.3, pose: AU_CENTRE, effort: 'passage' },
      { duree: 1.4, pause: 0.4, pose: portee, effort: 'excentrique' },
    ]),
  }),
  genouxAuTorseEnMarchant: () => ({ azimut: 56, cles: enEtreignantLesGenoux() }),
});
