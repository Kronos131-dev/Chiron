import { EN_DEGRES } from './appuis';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import type { Banc } from '../sellerie';

const HANCHE_EPAULE = 0.53;
const CHEVILLE_AU_REPOS = { haut: 0.0889, derriereLesOrteils: 0.1419 };
const TALON_LEVE = 75;
const HAUTEUR_DE_LA_PAUME = 0.045;

export const JAMBE_VERROUILLEE = 0.829;

// WHY: talon levé, le pied tourne autour de la base des orteils. La cheville avance et monte avec lui ;
// l'ignorer rapproche la hanche du pied et fait plier un genou qui doit rester tendu.
export function surLesOrteils(
  z: number,
  talon = TALON_LEVE,
  { ecart = 0.09, hauteur = 0 }: { ecart?: number; hauteur?: number } = {},
): { cheville: { y: number; z: number }; jambe: Jambe } {
  const angle = talon / EN_DEGRES;
  const { haut, derriereLesOrteils } = CHEVILLE_AU_REPOS;
  return {
    cheville: {
      y: hauteur + haut * Math.cos(angle) + derriereLesOrteils * Math.sin(angle),
      z: z + haut * Math.sin(angle) - derriereLesOrteils * Math.cos(angle),
    },
    jambe: { pied: [ecart, hauteur, z - derriereLesOrteils], talon, genou: [0, -1, 0.2] },
  };
}

export const DEBOUT: Jambe = { pied: [0.13, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] };
export const LE_LONG: Bras = { bras: [0.2, -1, 0.02], avant: [0.08, -1, 0.14], prise: [0, 0, 1] };
export const ASSIS_SUR_BANC: Jambe = {
  pied: [0.2, 0, 0.4],
  ouverture: 14,
  genou: [0.3, 1, 0.5],
};

export const surLeBuste = (main: Triplet, coude: Triplet, prise?: Triplet): Bras => ({
  main,
  coude,
  avecLeBuste: true,
  ...(prise && { prise }),
});

export const mainOuverteSurLeBuste = (main: Triplet, coude: Triplet, pronation: number): Bras => ({
  ...surLeBuste(main, coude),
  avecLaTete: true,
  tendue: true,
  pronation,
});

export const BRAS_CROISES: Bras = {
  ...surLeBuste([-0.1, 1.3, 0.19], [1, -0.5, 0.2]),
  tendue: true,
  pronation: 80,
};

export const mainsDerriereLaTete = (coude: Triplet): Bras => ({
  main: [0.105, 1.645, -0.02],
  coude,
  avecLeBuste: true,
  avecLaTete: true,
  paume: [-0.87, 0.45, -0.12],
  pouce: [0, -1, 0],
});

export const debout = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.914, 0],
  bras: LE_LONG,
  jambe: DEBOUT,
  ...surcharge,
});

export const assis = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.518, 0],
  bras: LE_LONG,
  jambe: ASSIS_SUR_BANC,
  ...surcharge,
});

export const penche = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.8, -0.2],
  penche: 68,
  dos: -6,
  tete: -24,
  bras: LE_LONG,
  jambe: DEBOUT,
  ...surcharge,
});

export const couche = (inclinaison: number, bras: Bras): Pose => ({
  bassin: [0, 0.56, 0],
  penche: -inclinaison,
  dos: inclinaison > 80 ? -10 : 0,
  tete: 6,
  bras,
  jambe: { pied: [0.3, 0, 0.3], ouverture: 18, genou: [0.4, 1, 0.6] },
});

export const allonge = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.125, 0],
  penche: -88,
  bras: { main: [0.3, 0.05, -0.05], coude: [1, 0, 0], paume: [0, 0, 1] },
  jambe: { pied: [0.13, 0, 0.45], genou: [0.1, 1, 0.3] },
  ...surcharge,
});

export const suspendu = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 1.12, -0.03],
  penche: 4,
  tete: -8,
  bras: { main: [0.42, 2.32, 0.02], coude: [1, -0.3, 0.2] },
  jambe: { cuisse: [0.08, -1, 0.12], tibia: [0.02, -0.75, -0.6] },
  ...surcharge,
});

const JAMBE_ENTIERE = 0.8255;
const CHEVILLE_DEPUIS_LE_TALON = { haut: 0.0889, devant: 0.048 };
const PART_DU_PIED_QUI_SUIT = 0.72;

// WHY: corps gainé d'un bloc, genoux tendus, talons au sol : tout pivote autour des talons et les
// orteils se lèvent. L'angle se compte depuis la verticale ; un genou qui plierait ferait tirer les
// jambes à la place du dos.
export function renverse(degres: number): Omit<Pose, 'bras'> {
  const angle = degres / EN_DEGRES;
  const pied = angle * PART_DU_PIED_QUI_SUIT;
  const { haut, devant } = CHEVILLE_DEPUIS_LE_TALON;
  const cheville = {
    y: haut * Math.cos(pied) + devant * Math.sin(pied),
    z: devant * Math.cos(pied) - haut * Math.sin(pied),
  };
  const jambe: Triplet = [0.04, -Math.cos(angle), Math.sin(angle)];
  return {
    bassin: [
      0,
      cheville.y + JAMBE_ENTIERE * Math.cos(angle),
      cheville.z - JAMBE_ENTIERE * Math.sin(angle),
    ],
    penche: -degres,
    tete: 10,
    jambe: {
      cuisse: jambe,
      tibia: jambe,
      genou: [0.1, Math.sin(angle), Math.cos(angle)],
      pointe: [0.1, Math.sin(pied), Math.cos(pied)],
    },
  };
}

interface Appuis {
  mains?: number;
  pieds?: number;
  ecart?: number;
  avance?: number;
}

export function enPlanche(
  epaule: number,
  { mains = 0, pieds = 0, ecart = 0.32, avance = 0 }: Appuis = {},
): Pose {
  const { cheville, jambe } = surLesOrteils(-0.812 + avance, TALON_LEVE, { hauteur: pieds });
  const pente = Math.asin((epaule - cheville.y) / (JAMBE_VERROUILLEE + HANCHE_EPAULE));
  return {
    bassin: [
      0,
      cheville.y + JAMBE_VERROUILLEE * Math.sin(pente),
      cheville.z + JAMBE_VERROUILLEE * Math.cos(pente),
    ],
    penche: 90 - pente * EN_DEGRES,
    tete: -18,
    bras: {
      main: [ecart, mains + HAUTEUR_DE_LA_PAUME, 0.48],
      coude: [0.75, 0.3, -1],
      paume: [0, 0, 1],
    },
    jambe,
  };
}

// WHY: la main libre d'un exercice à un bras est ouverte. L'agrès ne se dessine que dans une main
// fermée, c'est donc elle qui dit de quel côté se trouve la charge.
export const MAIN_LIBRE: Bras = {
  bras: [0.72, -0.8, -0.22],
  avant: [-0.72, -0.42, 0.34],
  paume: [-0.6, -0.6, 0.5],
};
export const MAIN_SUR_LA_HANCHE: Bras = {
  main: [0.2, 0.99, 0.06],
  coude: [1, 0, -0.4],
  avecLeBuste: true,
  paume: [-0.6, -0.6, 0.5],
};
export const FENDU: Pick<Pose, 'jambe' | 'jambeDroite'> = {
  jambe: { pied: [0.12, 0, 0.18], genou: [0.1, 0, 1] },
  jambeDroite: { pied: [0.12, 0, -0.28], talon: 16, genou: [0.1, 0, 1] },
};

export function bancVentral(
  [x, y, z]: Triplet,
  buste: number,
  de = -0.02,
  a = 0.56,
  devant = 0.18,
): Decor {
  const angle = buste / EN_DEGRES;
  const lieu = (haut: number): Triplet => [
    x,
    y + haut * Math.cos(angle) - devant * Math.sin(angle),
    z + haut * Math.sin(angle) + devant * Math.cos(angle),
  ];
  return { type: 'banc', de: lieu(de), a: lieu(a) };
}

export const BANC_PLAT: Decor = { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.98] };
export const TABOURET: Banc = { type: 'banc', de: [0, 0.4, 0.22], a: [0, 0.4, -0.24] };

export function bancIncline(degres: number): Decor[] {
  const angle = degres / EN_DEGRES;
  const longueur = 0.86;
  const pied: Triplet = [0, 0.43, -0.13];
  return [
    { type: 'banc', de: [0, 0.4, 0.24], a: [0, 0.4, -0.14] },
    {
      type: 'banc',
      de: pied,
      a: [0, pied[1] + longueur * Math.cos(angle), pied[2] - longueur * Math.sin(angle)],
      dossier: true,
    },
  ];
}

interface Tempo {
  aller?: number;
  retour?: number;
  enHaut?: number;
  enBas?: number;
}

export function entre(depart: Pose, arrivee: Pose, tempo: Tempo = {}): Cle[] {
  const { aller = 1.2, retour = 1.6, enHaut = 0.25, enBas = 0.25 } = tempo;
  return [
    { pose: depart, duree: retour, pause: enBas },
    { pose: arrivee, duree: aller, pause: enHaut },
  ];
}

const HANCHE = { ecart: 0.0937, haut: -0.0044 };
const FEMUR = 0.4137;
const TIBIA = 0.4155;

// WHY: un pied posé sur un ballon, un chariot ou un patin glisse en même temps que le bassin monte. On
// connaît la hanche et la cheville ; le genou est le seul point qui garde leurs longueurs.
export function jambeVers(
  [, y, z]: Triplet,
  [hauteur, devant]: [number, number],
  { ecart = 0.1, genou = [1, 0.3] as [number, number], pointe = [0, 1, 0.3] as Triplet } = {},
): Jambe {
  const [haut, long] = [hauteur - y - HANCHE.haut, devant - z];
  const distance = Math.min(Math.hypot(haut, long), FEMUR + TIBIA - 0.001);
  const versLeGenou = (FEMUR ** 2 + distance ** 2 - TIBIA ** 2) / (2 * distance);
  const ecartDuGenou = Math.sqrt(Math.max(0, FEMUR ** 2 - versLeGenou ** 2));
  const axe = [haut / distance, long / distance];
  const normale = [-axe[1], axe[0]];
  const sens = Math.sign(normale[0] * genou[0] + normale[1] * genou[1]) || 1;
  const pli = [0, 1].map((rang) => axe[rang] * versLeGenou + sens * normale[rang] * ecartDuGenou);
  const lateral = ecart - HANCHE.ecart;
  return {
    cuisse: [lateral / 2, pli[0], pli[1]],
    tibia: [lateral / 2, axe[0] * distance - pli[0], axe[1] * distance - pli[1]],
    genou: [0, sens * normale[0], sens * normale[1]],
    pointe,
  };
}

export const poteau = (x: number, z: number, hauteur = 1.9): Decor => ({
  type: 'tige',
  de: [x, 0, z],
  a: [x, hauteur, z],
  rayon: 0.03,
  matiere: 'fonte',
});

export const appuiHorizontal = (hauteur: number, z: number, x = 0, largeur = 0.9): Decor[] => [
  {
    type: 'tige',
    de: [x - largeur / 2, hauteur, z],
    a: [x + largeur / 2, hauteur, z],
    rayon: 0.022,
    matiere: 'acier',
  },
  poteau(x - largeur / 2, z, hauteur + 0.03),
  poteau(x + largeur / 2, z, hauteur + 0.03),
];

export const chaise = (x: number, z: number, dossier: 'arriere' | 'avant' = 'arriere'): Decor[] => {
  const fond = z + (dossier === 'arriere' ? -0.2 : 0.2);
  return [
    { type: 'caisson', lieu: [x, 0.43, z], taille: [0.42, 0.04, 0.42], matiere: 'bois' },
    { type: 'caisson', lieu: [x, 0.76, fond], taille: [0.42, 0.24, 0.03], matiere: 'bois' },
    ...[-0.19, 0.19].flatMap((cote): Decor[] => [
      montant(x + cote, 2 * z - fond, 0.42),
      montant(x + cote, fond, 0.88),
    ]),
  ];
};
const montant = (x: number, z: number, hauteur: number): Decor => ({
  type: 'tige',
  de: [x, 0, z],
  a: [x, hauteur, z],
  rayon: 0.017,
  matiere: 'bois',
});

export const mur = (z: number): Decor => ({
  type: 'caisson',
  lieu: [0, 0.95, z],
  taille: [1.3, 1.9, 0.06],
  matiere: 'pierre',
});
