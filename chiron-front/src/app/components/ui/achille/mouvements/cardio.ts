import { differer } from '../differe';
import { Cle, Decor, Lieu } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { melanger } from './appuis';
import { POUCES_EN_HAUT, PRONATION } from './membres';

export const TOUR = 2 * Math.PI;

export const surUnCycle = (chemin: (phase: number) => Pose, duree: number, images = 12): Cle[] =>
  Array.from({ length: images }, (_, rang) => ({
    duree: duree / images,
    pose: chemin((rang + 1) / images),
  }));

export type Instant = readonly [phase: number, ...valeurs: number[]];

// WHY: un geste cyclique se décrit par quelques instants placés sur le tour. Entre eux, une courbe
// passe par chaque point sans cassure, et la fin du tour rejoint son début.
export const auFilDuTour =
  (instants: readonly Instant[]) =>
  (phase: number): number[] => {
    const lieu = ((phase % 1) + 1) % 1;
    const total = instants.length;
    const instant = (rang: number) => {
      const tour = Math.floor(rang / total);
      const [quand, ...valeurs] = instants[rang - tour * total];
      return { quand: quand + tour, valeurs };
    };
    const suivant = instants.findIndex(([quand]) => quand > lieu);
    const rang = (suivant < 0 ? total : suivant) - 1;
    const [veille, a, b, lendemain] = [-1, 0, 1, 2].map((pas) => instant(rang + pas));
    const longueur = b.quand - a.quand;
    const part = (lieu - a.quand) / longueur;
    const [carre, cube] = [part ** 2, part ** 3];
    return a.valeurs.map((depart, axe) => {
      const arrivee = b.valeurs[axe];
      const enPartant = (arrivee - veille.valeurs[axe]) / (b.quand - veille.quand);
      const enArrivant = (lendemain.valeurs[axe] - depart) / (lendemain.quand - a.quand);
      return (
        depart * (2 * cube - 3 * carre + 1) +
        enPartant * longueur * (cube - 2 * carre + part) +
        arrivee * (3 * carre - 2 * cube) +
        enArrivant * longueur * (cube - carre)
      );
    });
  };

const DEMI_PEDALE = 0.014;
const DU_TALON_A_L_AXE = 0.1419;
const MANIVELLE = 0.165;

interface Pedalage {
  axe: Triplet;
  ecart: number;
  talon: (angle: number) => number;
  genou?: Triplet;
}

// WHY: l'axe de la pédale passe sous la base des orteils, pas sous la voûte. La cheville pousse vers le
// bas à l'avant du tour et relève le talon à l'arrière : c'est ce qui arrondit le coup de pédale.
const surLaPedale = (
  { axe: [, y, z], ecart, talon, genou = [0.02, 0.3, 1] }: Pedalage,
  angle: number,
): Jambe => {
  const leve = talon(angle);
  const semelle = (leve * Math.PI) / 180;
  return {
    pied: [
      ecart,
      y + MANIVELLE * Math.cos(angle) + DEMI_PEDALE * Math.cos(semelle),
      z + MANIVELLE * Math.sin(angle) + DEMI_PEDALE * Math.sin(semelle) - DU_TALON_A_L_AXE,
    ],
    talon: leve,
    genou,
  };
};

const PEDALER_ROND = (angle: number) => 15 - 12 * Math.sin(angle - 0.4);

interface Selle extends Pedalage {
  corps: (angle: number) => Omit<Pose, 'jambe' | 'jambeDroite'>;
}

const pedaler = ({ corps, ...pedalage }: Selle, duree: number): Cle[] =>
  surUnCycle((phase) => {
    const angle = TOUR * phase;
    return {
      ...corps(angle),
      objet: pedalage.axe,
      vol: 1,
      bascule: 360 * phase,
      jambe: surLaPedale(pedalage, angle),
      jambeDroite: surLaPedale(pedalage, angle + Math.PI),
    };
  }, duree);

const duPedalier = (x: number, y = 0): Lieu => ({ os: 'objet', ecart: [x, y, 0], tourne: true });
const tube = (de: Lieu, a: Lieu, rayon = 0.02, matiere?: 'acier' | 'cuir' | 'fonte'): Decor => ({
  type: 'tige',
  de,
  a,
  rayon,
  matiere: matiere ?? 'fonte',
});
const desDeuxCotesDe = (decor: (cote: 1 | -1) => Decor[]): Decor[] => [...decor(1), ...decor(-1)];

const pedalier = (ecart: number): Decor[] => [
  tube(duPedalier(-0.05), duPedalier(0.05), 0.026, 'acier'),
  tube(duPedalier(-0.062), duPedalier(-0.068), 0.09),
  ...desDeuxCotesDe((cote) => [
    tube(duPedalier(cote * 0.066), duPedalier(cote * 0.066, cote * MANIVELLE), 0.011, 'acier'),
    tube(
      duPedalier(cote * 0.06, cote * MANIVELLE),
      duPedalier(cote * (ecart + 0.045), cote * MANIVELLE),
      0.012,
      'cuir',
    ),
  ]),
];

const selleSous = ([, y, z]: Triplet, large = 0.15): Decor[] => [
  {
    type: 'caisson',
    lieu: [0, y - 0.108, z - 0.035],
    taille: [large, 0.05, 0.15],
    matiere: 'cuir',
  },
  {
    type: 'caisson',
    lieu: [0, y - 0.108, z + 0.085],
    taille: [0.045, 0.042, 0.15],
    matiere: 'cuir',
  },
];

const AXE_DU_VELO: Triplet = [0, 0.3, 0.18];
const ASSISE: Triplet = [0, 1.05, -0.06];
const GUIDON: Triplet = [0.24, 1.075, 0.66];
const [ROUE_ARRIERE, ROUE_AVANT]: Triplet[] = [
  [0, 0.335, -0.24],
  [0, 0.335, 0.82],
];
const [POTENCE, DOUILLE]: Triplet[] = [
  [0, 0.94, 0.53],
  [0, 0.76, 0.6],
];
const TIGE_DE_SELLE: Triplet = [0, ASSISE[1] - 0.12, ASSISE[2] - 0.02];

const VELO: Decor[] = [
  { type: 'volant', lieu: ROUE_ARRIERE, rayon: 0.335, jante: true, rapport: 2 },
  { type: 'volant', lieu: ROUE_AVANT, rayon: 0.335, jante: true, rapport: 2 },
  ...pedalier(0.11),
  ...selleSous(ASSISE),
  tube(AXE_DU_VELO, TIGE_DE_SELLE, 0.017),
  tube([0, 0.84, -0.035], [0, 0.9, 0.545], 0.016),
  tube(AXE_DU_VELO, [0, 0.8, 0.585], 0.021),
  tube(POTENCE, DOUILLE, 0.023),
  tube(POTENCE, [0, GUIDON[1] - 0.02, GUIDON[2]], 0.015, 'acier'),
  tube([-0.32, GUIDON[1], GUIDON[2]], [0.32, GUIDON[1], GUIDON[2]], 0.0145),
  ...desDeuxCotesDe((cote) => [
    tube([cote * 0.02, 0.34, 0.16], [cote * 0.055, ...ROUE_ARRIERE.slice(1)] as Triplet, 0.01),
    tube([cote * 0.02, 0.84, -0.035], [cote * 0.055, ...ROUE_ARRIERE.slice(1)] as Triplet, 0.009),
    tube([cote * 0.045, 0.74, 0.606], [cote * 0.05, ...ROUE_AVANT.slice(1)] as Triplet, 0.013),
    tube([0, 0.74, 0.606], [cote * 0.045, 0.74, 0.606], 0.016),
    tube([cote * 0.17, GUIDON[1], GUIDON[2]], [cote * 0.325, GUIDON[1], GUIDON[2]], 0.0185, 'cuir'),
  ]),
];

const enSelle = (penche: number): Selle => ({
  axe: AXE_DU_VELO,
  ecart: 0.11,
  talon: PEDALER_ROND,
  corps: (angle) => ({
    bassin: ASSISE,
    penche,
    dos: 8,
    tete: -26,
    omoplates: -4,
    roulis: 1.2 * Math.sin(angle),
    bras: { main: GUIDON, coude: [0.7, -1, -0.4], prise: PRONATION },
  }),
});

const VOLANT_D_INERTIE: Triplet = [0, 0.34, 0.78];

const VELO_D_APPARTEMENT: Decor[] = [
  { type: 'volant', lieu: VOLANT_D_INERTIE, rayon: 0.24, rapport: 3 },
  ...pedalier(0.11),
  ...selleSous(ASSISE),
  tube([0, 0.05, -0.42], [0, 0.05, 1.02], 0.035),
  tube([-0.27, 0.03, -0.42], [0.27, 0.03, -0.42], 0.03),
  tube([-0.27, 0.03, 1.02], [0.27, 0.03, 1.02], 0.03),
  tube([0, 0.05, 0.1], AXE_DU_VELO, 0.032),
  tube(AXE_DU_VELO, TIGE_DE_SELLE, 0.026),
  tube([0, 0.5, 0.06], [0, 0.62, 0.52], 0.028),
  tube([0, 0.05, 0.4], [0, 1.02, 0.6], 0.03),
  tube([0, 1.02, 0.6], [0, GUIDON[1], GUIDON[2]], 0.016, 'acier'),
  tube([-0.26, GUIDON[1], GUIDON[2]], [0.26, GUIDON[1], GUIDON[2]], 0.0165, 'cuir'),
  { type: 'caisson', lieu: [0, 1.2, 0.66], taille: [0.19, 0.13, 0.025], incline: -28 },
  tube([0, 1.04, 0.62], [0, 1.18, 0.655], 0.012),
  ...desDeuxCotesDe((cote) => [
    tube([cote * 0.05, 0.06, 0.78], [cote * 0.05, 0.34, 0.78], 0.014),
    tube([cote * 0.05, 0.34, 0.78], [cote * 0.03, 0.6, 0.52], 0.014),
  ]),
];

const COUCHE_A_VELO = {
  bassin: [0, 0.6, -0.42] as Triplet,
  axe: [0, 0.44, 0.4] as Triplet,
  poignees: [0.29, 0.62, -0.18] as Triplet,
};

const ALLONGE_SUR_LE_VELO: Selle = {
  axe: COUCHE_A_VELO.axe,
  ecart: 0.11,
  talon: (angle) => -48 - 8 * Math.sin(angle - 0.6),
  genou: [0.03, 1, 0.2],
  corps: () => ({
    bassin: COUCHE_A_VELO.bassin,
    penche: -24,
    dos: 6,
    tete: 10,
    bras: { main: COUCHE_A_VELO.poignees, coude: [0.7, -0.6, -0.8], prise: [0, 0.25, 1] },
  }),
};

const VELO_ALLONGE: Decor[] = [
  ...pedalier(0.11),
  { type: 'volant', lieu: [0, 0.24, 0.6], rayon: 0.16, rapport: 3 },
  {
    type: 'caisson',
    lieu: [0, 0.47, -0.36],
    taille: [0.4, 0.07, 0.42],
    incline: -5,
    matiere: 'cuir',
  },
  {
    type: 'caisson',
    lieu: [0, 0.88, -0.68],
    taille: [0.38, 0.6, 0.06],
    incline: -24,
    matiere: 'cuir',
  },
  tube([0, 0.05, -0.85], [0, 0.05, 0.84], 0.035),
  tube([-0.27, 0.03, -0.85], [0.27, 0.03, -0.85], 0.03),
  tube([-0.27, 0.03, 0.84], [0.27, 0.03, 0.84], 0.03),
  tube([0, 0.05, -0.36], [0, 0.44, -0.36], 0.036),
  tube([0, 0.4, -0.56], [0, 0.95, -0.76], 0.024),
  tube([0, 0.05, 0.4], COUCHE_A_VELO.axe, 0.032),
  tube(COUCHE_A_VELO.axe, [0, 1.02, 0.62], 0.028),
  { type: 'caisson', lieu: [0, 1.08, 0.63], taille: [0.26, 0.18, 0.03], incline: -20 },
  ...desDeuxCotesDe((cote) => [
    tube([cote * 0.2, 0.42, -0.36], [cote * 0.29, 0.44, -0.34], 0.013, 'acier'),
    tube([cote * 0.29, 0.44, -0.34], [cote * 0.29, 0.6, -0.24], 0.013, 'acier'),
    tube([cote * 0.29, 0.6, -0.25], [cote * 0.29, 0.64, -0.09], 0.017, 'cuir'),
    tube([cote * 0.05, 0.05, 0.6], [cote * 0.05, 0.24, 0.6], 0.014),
  ]),
];

const PIVOT_DES_LEVIERS: Triplet = [0.15, 0.4, 0.42];
const LEVIERS = { x: 0.24, haut: 1.22, devant: 0.42, course: 0.13 };

const poigneeDeLevier = (avance: number): Triplet => [
  LEVIERS.x,
  LEVIERS.haut,
  LEVIERS.devant + LEVIERS.course * avance,
];
const auLevier = (avance: number): Bras => ({
  main: poigneeDeLevier(avance),
  coude: [0.7, -1, -0.5],
  prise: POUCES_EN_HAUT,
});

const A_L_ASSAUT: Selle = {
  axe: AXE_DU_VELO,
  ecart: 0.11,
  talon: PEDALER_ROND,
  corps: (angle) => ({
    bassin: ASSISE,
    penche: 14,
    dos: 5,
    tete: -8,
    torsion: 6 * Math.sin(angle),
    bras: auLevier(-Math.sin(angle)),
    brasDroit: auLevier(Math.sin(angle)),
  }),
};

const levierSousLaMain = (os: 'mainG' | 'mainD', [x, y, z]: Triplet): Decor[] => {
  const cote = os === 'mainG' ? 1 : -1;
  const pivot: Triplet = [cote * x, y, z];
  return [
    tube(pivot, { os, ecart: [0, -0.07, 0] }, 0.016),
    tube({ os, ecart: [0, -0.08, 0] }, { os, ecart: [0, 0.09, 0] }, 0.018, 'cuir'),
    tube([cote * (x - 0.03), y, z], [cote * (x + 0.02), y, z], 0.026, 'acier'),
  ];
};

const VENTILATEUR: Triplet = [0, 0.42, 0.84];

const VELO_A_VENTILATEUR: Decor[] = [
  { type: 'volant', lieu: VENTILATEUR, rayon: 0.31, jante: true, rapport: 3 },
  tube(
    [-0.055, ...VENTILATEUR.slice(1)] as Triplet,
    [0.055, ...VENTILATEUR.slice(1)] as Triplet,
    0.11,
  ),
  ...pedalier(0.11),
  ...selleSous(ASSISE),
  tube([0, 0.05, -0.42], [0, 0.05, 1.12], 0.035),
  tube([-0.27, 0.03, -0.42], [0.27, 0.03, -0.42], 0.03),
  tube([-0.27, 0.03, 1.12], [0.27, 0.03, 1.12], 0.03),
  tube([0, 0.05, 0.1], AXE_DU_VELO, 0.032),
  tube(AXE_DU_VELO, TIGE_DE_SELLE, 0.026),
  tube([0, 0.34, 0.22], [0, 0.44, 0.46], 0.032),
  tube([-0.13, 0.4, 0.42], [0.13, 0.4, 0.42], 0.02, 'acier'),
  tube([0, 0.4, 0.44], [0, 1.0, 0.7], 0.026),
  { type: 'caisson', lieu: [0, 1.06, 0.71], taille: [0.2, 0.15, 0.03], incline: -25 },
  ...levierSousLaMain('mainG', PIVOT_DES_LEVIERS),
  ...levierSousLaMain('mainD', PIVOT_DES_LEVIERS),
  ...desDeuxCotesDe((cote) => [
    tube([cote * 0.07, 0.06, 0.84], [cote * 0.07, 0.42, 0.84], 0.016),
    tube([cote * 0.07, 0.42, 0.84], [cote * 0.02, 0.6, 0.53], 0.014),
  ]),
];

const MANIVELLE_DE_L_ELLIPTIQUE = 0.2;
const MOYEU_ARRIERE: Triplet = [0, 0.3, -0.68];
const RAIL = { long: 1.36, hautDevant: 0.28, pedale: 0.62 };
const ECART_DES_PEDALES = 0.14;
const HAUTEUR_DE_LA_PEDALE = 0.04;

interface PiedPorte {
  pied: Triplet;
  talon: number;
}

// WHY: sur un elliptique, la pédale est posée sur un bras qui tourne à l'arrière et roule à l'avant.
// Le pied ne décrit donc pas un cercle mais un ovale aplati, le talon suivant l'inclinaison du bras.
const surLeRail = (angle: number): PiedPorte => {
  const [, y, z] = MOYEU_ARRIERE;
  const arriere = [
    y + MANIVELLE_DE_L_ELLIPTIQUE * Math.cos(angle),
    z + MANIVELLE_DE_L_ELLIPTIQUE * Math.sin(angle),
  ];
  const pente = Math.asin((arriere[0] - RAIL.hautDevant) / RAIL.long);
  const [cosinus, sinus] = [Math.cos(pente), Math.sin(pente)];
  const surLAxe = [
    arriere[0] - RAIL.pedale * sinus + HAUTEUR_DE_LA_PEDALE * cosinus,
    arriere[1] + RAIL.pedale * cosinus + HAUTEUR_DE_LA_PEDALE * sinus,
  ];
  const talon = (pente * 180) / Math.PI;
  return {
    pied: [
      ECART_DES_PEDALES,
      surLAxe[0] - DU_TALON_A_L_AXE * sinus,
      surLAxe[1] + DU_TALON_A_L_AXE * (cosinus - 1),
    ],
    talon,
  };
};

const jambeSurPedale = ({ pied, talon }: PiedPorte): Jambe => ({
  pied,
  talon,
  genou: [0.05, 0, 1],
});

const LEVIER_DEBOUT = { x: 0.27, haut: 1.3, devant: 0.42, course: 0.15 };
const PIVOT_DEBOUT: Triplet = [0.27, 0.82, 0.62];
const auLevierDebout = (avance: number): Bras => ({
  main: [
    LEVIER_DEBOUT.x,
    LEVIER_DEBOUT.haut - 0.02 * avance,
    LEVIER_DEBOUT.devant + LEVIER_DEBOUT.course * avance,
  ],
  coude: [0.6, -1, -0.5],
  prise: [0, 1, -0.15],
});

interface Foulee {
  pied: (angle: number) => PiedPorte;
  bassin: Triplet;
  penche: number;
  axe: Triplet;
}

const glisser = ({ pied, bassin: [x, y, z], penche, axe }: Foulee, duree: number): Cle[] =>
  surUnCycle((phase) => {
    const angle = TOUR * phase;
    return {
      bassin: [x + 0.012 * Math.cos(angle), y + 0.008 * Math.cos(2 * angle), z],
      penche,
      tete: -5,
      torsion: 7 * Math.sin(angle),
      roulis: 1.5 * Math.cos(angle),
      bras: auLevierDebout(-Math.sin(angle)),
      brasDroit: auLevierDebout(Math.sin(angle)),
      jambe: jambeSurPedale(pied(angle)),
      jambeDroite: jambeSurPedale(pied(angle + Math.PI)),
      objet: axe,
      vol: 1,
      bascule: 360 * phase,
    };
  }, duree);

const pedaleSousLePied = (os: 'piedG' | 'piedD'): Decor => ({
  type: 'caisson',
  lieu: { os, ecart: [0, -0.115, 0.045], tourne: true },
  taille: [0.135, 0.03, 0.34],
  matiere: 'cuir',
});

const socle = (arriere: number, avant: number, demi = 0.3): Decor[] => [
  tube([0, 0.05, arriere], [0, 0.05, avant], 0.04),
  tube([-demi, 0.03, arriere], [demi, 0.03, arriere], 0.03),
  tube([-demi, 0.03, avant], [demi, 0.03, avant], 0.03),
];

const matAvecEcran = (z: number, haut = 1.42): Decor[] => [
  tube([0, 0.05, z], [0, haut, z - 0.02], 0.034),
  { type: 'caisson', lieu: [0, haut + 0.06, z - 0.05], taille: [0.34, 0.22, 0.045], incline: -18 },
];

const ELLIPTIQUE: Decor[] = [
  ...socle(-0.86, 0.92),
  ...matAvecEcran(0.72),
  { type: 'volant', lieu: MOYEU_ARRIERE, rayon: 0.24 },
  tube([0, 0.05, -0.68], MOYEU_ARRIERE, 0.03),
  tube([-0.27, 0.82, 0.62], [0.27, 0.82, 0.62], 0.02, 'acier'),
  ...(['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    const x = signe * ECART_DES_PEDALES;
    const pin: Lieu = {
      os: 'objet',
      ecart: [x, signe * MANIVELLE_DE_L_ELLIPTIQUE, 0],
      tourne: true,
    };
    const devant: Lieu = { os: `pied${cote}`, ecart: [0, -0.13, 0.86], tourne: true };
    return [
      pedaleSousLePied(`pied${cote}`),
      tube(pin, devant, 0.017),
      tube(
        { os: 'objet', ecart: [signe * 0.05, signe * MANIVELLE_DE_L_ELLIPTIQUE, 0], tourne: true },
        pin,
        0.014,
        'acier',
      ),
      tube([signe * PIVOT_DEBOUT[0], PIVOT_DEBOUT[1], PIVOT_DEBOUT[2]], devant, 0.016),
      ...levierSousLaMain(`main${cote}`, PIVOT_DEBOUT),
    ];
  }),
];

const PENDULE = { y: 0.98, z: -0.16, long: 0.84 };

// WHY: ici la pédale pend au bout d'un bras : elle monte en avançant, et descend en reculant. Le pied
// suit un arc, talon à plat, comme sur une pente que l'on gravirait sans jamais l'atteindre.
const surLArc = (angle: number): PiedPorte => {
  const ouverture = ((13 + 18 * Math.sin(angle)) * Math.PI) / 180;
  const talon = 10 - 9 * Math.sin(angle);
  return {
    pied: [
      ECART_DES_PEDALES,
      PENDULE.y - PENDULE.long * Math.cos(ouverture) + HAUTEUR_DE_LA_PEDALE,
      PENDULE.z + PENDULE.long * Math.sin(ouverture) - 0.05,
    ],
    talon,
  };
};

const MACHINE_A_ARC: Decor[] = [
  ...socle(-0.72, 0.92, 0.36),
  ...matAvecEcran(0.72),
  { type: 'volant', lieu: [0, 0.34, 0.8], rayon: 0.2 },
  tube([-0.27, 0.82, 0.62], [0.27, 0.82, 0.62], 0.02, 'acier'),
  ...(['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    const pivot: Triplet = [signe * 0.36, PENDULE.y, PENDULE.z];
    const sousLePied: Lieu = { os: `pied${cote}`, ecart: [0, -0.13, 0.05], tourne: true };
    const aCote: Lieu = { os: `pied${cote}`, ecart: [signe * 0.12, -0.13, 0.05], tourne: true };
    return [
      pedaleSousLePied(`pied${cote}`),
      tube(sousLePied, aCote, 0.016),
      tube(aCote, pivot, 0.018),
      tube(pivot, [signe * 0.36, 0.04, -0.72], 0.026),
      tube(pivot, [signe * 0.36, 0.04, 0.3], 0.026),
      tube([signe * 0.36, 0.04, -0.72], [signe * 0.36, 0.04, 0.92], 0.024),
      ...levierSousLaMain(`main${cote}`, PIVOT_DEBOUT),
    ];
  }),
];

const PEDALE_DE_STEPPER = { milieu: 0.27, course: 0.115, z: 0.0, pivot: [0.3, 0.74] };

const surLaMarcheMobile = (angle: number): Jambe => ({
  pied: [
    ECART_DES_PEDALES,
    PEDALE_DE_STEPPER.milieu + PEDALE_DE_STEPPER.course * Math.cos(angle),
    PEDALE_DE_STEPPER.z,
  ],
  talon: 4 - 3 * Math.cos(angle),
  genou: [0.06, 0, 1],
});

const MAIN_COURANTE: Bras = {
  main: [0.33, 1.16, 0.36],
  coude: [0.7, -0.6, -1],
  prise: [0, 0.2, 1],
};

const grimperSurPlace = (duree: number): Cle[] =>
  surUnCycle((phase) => {
    const angle = TOUR * phase;
    return {
      bassin: [0.02 * -Math.cos(angle), 1.05 + 0.01 * Math.cos(2 * angle), 0.0],
      penche: 9,
      tete: -5,
      roulis: 2.2 * Math.cos(angle),
      torsion: 3 * Math.cos(angle),
      bras: MAIN_COURANTE,
      jambe: surLaMarcheMobile(angle),
      jambeDroite: surLaMarcheMobile(angle + Math.PI),
    };
  }, duree);

const rampes = (haut: number, de: number, a: number, x = 0.33): Decor[] =>
  desDeuxCotesDe((cote) => [
    tube([cote * x, haut - 0.03, de], [cote * x, haut + 0.02, a], 0.019, 'cuir'),
    tube([cote * x, haut + 0.02, a], [cote * 0.04, haut + 0.06, a + 0.06], 0.017),
  ]);

const STEPPER: Decor[] = [
  ...socle(-0.4, 0.92),
  ...matAvecEcran(0.72),
  ...rampes(1.14, 0.08, 0.62),
  { type: 'caisson', lieu: [0, 0.24, 0.78], taille: [0.42, 0.4, 0.26] },
  ...(['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    return [
      pedaleSousLePied(`pied${cote}`),
      tube(
        { os: `pied${cote}`, ecart: [0, -0.14, 0.1], tourne: true },
        [signe * ECART_DES_PEDALES, ...PEDALE_DE_STEPPER.pivot] as Triplet,
        0.022,
      ),
    ];
  }),
];

const MARCHE = { haut: 0.19, long: 0.235 };
const APPUI_SUR_LA_MARCHE = 0.6;
const PREMIERE_MARCHE = { y: 0.57, z: 0.2 };

// WHY: sur un escalier mécanique, c'est la marche qui descend et le corps qui reste. Le pied posé
// recule et s'abaisse avec elle ; il repart quand la marche suivante a reçu l'autre pied.
const surLEscalier = (phase: number): Jambe => {
  const part = ((phase % 1) + 1) % 1;
  const descente = (duree: number) => 2 * duree;
  const { y, z } = PREMIERE_MARCHE;
  const genou: Triplet = [0.06, 0, 1];
  if (part <= APPUI_SUR_LA_MARCHE) {
    const passees = descente(part);
    return {
      pied: [0.11, y - MARCHE.haut * passees, z - MARCHE.long * passees],
      talon: 26 * Math.max(0, part / APPUI_SUR_LA_MARCHE - 0.65) * (1 / 0.35),
      genou,
    };
  }
  const envol = (part - APPUI_SUR_LA_MARCHE) / (1 - APPUI_SUR_LA_MARCHE);
  const lisse = envol * envol * (3 - 2 * envol);
  const passees = descente(APPUI_SUR_LA_MARCHE) * (1 - lisse);
  const monte = Math.min(1, lisse * 1.12);
  return {
    pied: [
      0.11,
      y -
        MARCHE.haut * descente(APPUI_SUR_LA_MARCHE) * (1 - monte) +
        0.07 * Math.sin(Math.PI * envol),
      z - MARCHE.long * passees - 0.05 * Math.sin(Math.PI * envol),
    ],
    talon: melanger(26, 0, envol) + 12 * Math.sin(Math.PI * envol),
    genou,
  };
};

const monterSansFin = (duree: number, images = 16): Cle[] => {
  const pose = (phase: number): Pose => ({
    bassin: [
      0.02 * Math.cos(TOUR * (phase - 0.25)),
      1.235 + 0.014 * Math.cos(2 * TOUR * (phase - 0.32)),
      -0.02,
    ],
    penche: 11,
    tete: -6,
    torsion: 4 * Math.cos(TOUR * phase),
    roulis: 2 * Math.cos(TOUR * (phase - 0.25)),
    bras: { main: [0.36, 1.36, 0.34], coude: [0.7, -0.6, -1], prise: [0, 0.35, 1] },
    jambe: surLEscalier(phase),
    jambeDroite: surLEscalier(phase + 0.5),
    objet: [
      0,
      PREMIERE_MARCHE.y - 2 * MARCHE.haut * phase,
      PREMIERE_MARCHE.z - 2 * MARCHE.long * phase,
    ],
    vol: 1,
  });
  return [
    { duree: 0.01, coupe: true, pose: pose(0) },
    ...Array.from({ length: images }, (_, rang) => ({
      duree: duree / images,
      pose: pose((rang + 1) / images),
    })),
  ];
};

const ESCALIER_SANS_FIN: Decor[] = [
  ...[-2, -1, 0, 1, 2, 3, 4, 5].map(
    (rang): Decor => ({
      type: 'caisson',
      lieu: {
        os: 'objet',
        ecart: [0, (rang - 0.5) * MARCHE.haut, rang * MARCHE.long + 0.055],
      },
      taille: [0.56, MARCHE.haut - 0.012, MARCHE.long + 0.01],
      visibleEntre: [0, 1.22],
    }),
  ),
  { type: 'caisson', lieu: [0, 0.62, 1.1], taille: [0.72, 1.24, 0.58] },
  { type: 'caisson', lieu: [0, 0.1, -0.4], taille: [0.62, 0.2, 0.58] },
  ...desDeuxCotesDe((cote) => [
    tube([cote * 0.32, 0.05, -0.46], [cote * 0.32, 0.95, 0.84], 0.045),
    tube([cote * 0.36, 0.05, -0.46], [cote * 0.36, 1.2, -0.34], 0.022),
    tube([cote * 0.36, 1.2, -0.34], [cote * 0.36, 1.56, 0.92], 0.02, 'cuir'),
    tube([cote * 0.36, 1.56, 0.92], [cote * 0.36, 1.2, 0.92], 0.022),
  ]),
  tube([0, 1.2, 0.98], [0, 1.72, 0.92], 0.03),
  { type: 'caisson', lieu: [0, 1.76, 0.9], taille: [0.38, 0.24, 0.045], incline: -18 },
];

const COLONNE = { bas: [0, 0.06, 0.42] as Triplet, haut: [0, 2.3, 0.66] as Triplet };
const AMPLITUDE_DU_GRIMPEUR = { main: 0.17, pied: 0.15 };
const surLaColonne = (y: number): number =>
  COLONNE.bas[2] +
  ((COLONNE.haut[2] - COLONNE.bas[2]) * (y - COLONNE.bas[1])) / (COLONNE.haut[1] - COLONNE.bas[1]);

const grimperALaColonne = (duree: number): Cle[] =>
  surUnCycle((phase) => {
    const montee = Math.sin(TOUR * phase);
    const main = (haut: number): Bras => {
      const y = 1.66 + AMPLITUDE_DU_GRIMPEUR.main * haut;
      return {
        main: [0.19, y, surLaColonne(y) - 0.12],
        coude: [0.8, -0.8, -0.2],
        prise: PRONATION,
      };
    };
    const pied = (haut: number): Jambe => ({
      pied: [0.12, 0.3 + AMPLITUDE_DU_GRIMPEUR.pied * haut, 0.11],
      talon: 14 - 5 * haut,
      genou: [0.3, 0, 1],
    });
    return {
      bassin: [0, 1.08, -0.06],
      penche: 11,
      tete: -10,
      roulis: -2.5 * montee,
      flanc: 5 * montee,
      bras: main(montee),
      brasDroit: main(-montee),
      jambe: pied(montee),
      jambeDroite: pied(-montee),
    };
  }, duree);

const GRIMPEUR: Decor[] = [
  tube(COLONNE.bas, COLONNE.haut, 0.055),
  tube([0, 0.05, -0.32], [0, 0.05, 0.95], 0.04),
  tube([-0.32, 0.03, -0.32], [0.32, 0.03, -0.32], 0.03),
  tube([-0.32, 0.03, 0.95], [0.32, 0.03, 0.95], 0.03),
  tube([0, 0.05, 0.9], [0, 1.35, 0.57], 0.03),
  { type: 'caisson', lieu: [0, 1.5, 0.5], taille: [0.16, 0.2, 0.04], incline: -8 },
  ...(['G', 'D'] as const).flatMap((cote): Decor[] => {
    const signe = cote === 'G' ? 1 : -1;
    return [
      pedaleSousLePied(`pied${cote}`),
      tube(
        { os: `pied${cote}`, ecart: [0, -0.13, 0.16], tourne: true },
        { os: `pied${cote}`, ecart: [signe * -0.08, -0.06, 0.36] },
        0.015,
        'acier',
      ),
      tube(
        { os: `main${cote}`, ecart: [signe * 0.06, 0, 0] },
        { os: `main${cote}`, ecart: [signe * -0.13, 0, 0] },
        0.017,
        'cuir',
      ),
      tube(
        { os: `main${cote}`, ecart: [signe * -0.13, 0, 0] },
        { os: `main${cote}`, ecart: [signe * -0.15, 0, 0.12] },
        0.015,
        'acier',
      ),
    ];
  }),
];

export const CARDIO = differer({
  velo: () => ({ azimut: 82, continu: true, decor: VELO, cles: pedaler(enSelle(46), 0.72) }),
  veloDAppartement: () => ({
    azimut: 76,
    continu: true,
    decor: VELO_D_APPARTEMENT,
    cles: pedaler(enSelle(42), 0.72),
  }),
  veloAllonge: () => ({
    azimut: 74,
    continu: true,
    decor: VELO_ALLONGE,
    cles: pedaler(ALLONGE_SUR_LE_VELO, 0.8),
  }),
  veloAVentilateur: () => ({
    azimut: 66,
    continu: true,
    decor: VELO_A_VENTILATEUR,
    cles: pedaler(A_L_ASSAUT, 0.85),
  }),
  elliptique: () => ({
    azimut: 70,
    continu: true,
    decor: ELLIPTIQUE,
    cles: glisser(
      { pied: surLeRail, bassin: [0, 1.055, -0.02], penche: 4, axe: MOYEU_ARRIERE },
      1.15,
    ),
  }),
  fouleeEnArc: () => ({
    azimut: 66,
    continu: true,
    decor: MACHINE_A_ARC,
    cles: glisser({ pied: surLArc, bassin: [0, 1.03, 0.0], penche: 6, axe: [0, 0.34, 0.8] }, 1.1),
  }),
  stepper: () => ({ azimut: 118, continu: true, decor: STEPPER, cles: grimperSurPlace(1.3) }),
  escalierSansFin: () => ({
    azimut: 116,
    continu: true,
    decor: ESCALIER_SANS_FIN,
    cles: monterSansFin(1.6),
  }),
  grimpeurVertical: () => ({
    azimut: 122,
    continu: true,
    decor: GRIMPEUR,
    cles: grimperALaColonne(1.15),
  }),
});
