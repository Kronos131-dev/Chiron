import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { Instant, TOUR, auFilDuTour, surUnCycle } from './cardio';

const SURFACE = 0.95;
const EPAULE = { x: 0.263, y: 1.429, z: -0.041 };
const EAU: Decor = { type: 'eau', hauteur: SURFACE };

const POUCES_VERS_LE_DEDANS: Triplet = [-1, 0, 0.6];
const POUCES_VERS_LE_CIEL: Triplet = [-0.35, 0.7, -0.6];

const EXTENSION_DE_CHEVILLE = 34;

const enRadians = (degres: number) => (degres * Math.PI) / 180;

// WHY: chaque nage se lit depuis l'épaule du nageur : la main plus ou moins loin sur le côté, vers la
// tête, et vers le fond du bassin. Le coude a sa propre course, car c'est lui qui fait une bonne prise
// d'eau : il reste haut pendant que la main descend.
const brasDansLEau = (
  course: (phase: number) => number[],
  phase: number,
  pouce: Triplet = POUCES_VERS_LE_DEDANS,
): Bras => {
  const [dehors, tete, fond, ...coude] = course(phase);
  return {
    main: [EPAULE.x + dehors, EPAULE.y + tete, EPAULE.z + fond],
    coude: coude as Triplet,
    avecLeBuste: true,
    prise: pouce,
    tendue: true,
  };
};

const CRAWL: Instant[] = [
  [0, -0.05, 0.53, 0.12, 0.7, 0.2, -0.6],
  [0.14, -0.04, 0.54, 0.2, 0.9, 0.5, -0.5],
  [0.28, 0.0, 0.36, 0.42, 1, 0.7, -0.3],
  [0.42, -0.1, 0.02, 0.46, 1, 0.3, -0.35],
  [0.54, -0.06, -0.3, 0.36, 0.8, -0.1, -0.8],
  [0.64, 0.02, -0.55, 0.12, 0.5, 0, -1],
  [0.73, 0.15, -0.36, 0.02, 0.5, 0.1, -1],
  [0.83, 0.22, 0.05, 0.08, 0.5, 0.1, -1],
  [0.92, 0.08, 0.37, 0.03, 0.7, 0.1, -0.9],
];
const crawl = auFilDuTour(CRAWL);

interface Battement {
  coups: number;
  amplitude: number;
  milieu?: number;
}

// WHY: le battement part de la hanche. Le genou ne plie que de quelques degrés, en retard sur la cuisse,
// et la cheville suit comme une palme : pédaler des genoux freinerait au lieu de propulser.
const battre = (
  phase: number,
  { coups, amplitude, milieu = 0 }: Battement,
): Pick<Pose, 'jambe' | 'jambeDroite'> => {
  const jambe = (decalage: number): Jambe => {
    const angle = TOUR * (coups * phase + decalage);
    const cuisse = enRadians(milieu + amplitude * Math.sin(angle));
    const tibia = cuisse - enRadians(13 + 12 * Math.sin(angle - 1.4));
    const pied = tibia + enRadians(EXTENSION_DE_CHEVILLE - 9 * Math.sin(angle - 2.2));
    return {
      cuisse: [0.03, -Math.cos(cuisse), Math.sin(cuisse)],
      tibia: [0.0, -Math.cos(tibia), Math.sin(tibia)],
      genou: [0, Math.sin(cuisse), Math.cos(cuisse)],
      pointe: [-0.05, -Math.cos(pied), Math.sin(pied)],
      avecLeBassin: true,
    };
  };
  return { jambe: jambe(0), jambeDroite: jambe(0.5) };
};

const JAMBES_IMMOBILES: Pick<Pose, 'jambe'> = {
  jambe: {
    cuisse: [0.02, -1, 0.02],
    tibia: [-0.01, -1, -0.05],
    genou: [0, 0, 1],
    pointe: [-0.05, -1, 0.55],
    avecLeBassin: true,
  },
};

const ENTREE_DE_LA_RESPIRATION = 0.52;
const DUREE_DE_LA_RESPIRATION = 0.34;

const respirer = (phase: number): number => {
  const part = (((phase - ENTREE_DE_LA_RESPIRATION) % 1) + 1) % 1;
  return part < DUREE_DE_LA_RESPIRATION
    ? Math.sin((Math.PI * part) / DUREE_DE_LA_RESPIRATION) ** 1.4
    : 0;
};

// WHY: le crawl se nage en roulant d'une épaule sur l'autre, la tête dans l'axe. Pour respirer, elle
// tourne avec les épaules, un œil dans l'eau ; la lever ferait couler les jambes.
const nagerLeCrawl = (
  jambes: (phase: number) => Partial<Pose>,
  duree: number,
  images = 20,
): Cle[] =>
  surUnCycle(
    (phase) => {
      const roule = 27 * Math.cos(TOUR * (phase - 0.18));
      return {
        bassin: [0, SURFACE - 0.1, 0],
        penche: 89,
        roule: -roule * 0.45,
        torsion: -roule * 0.75,
        dos: -4,
        tete: -8,
        regard: roule * 1.2 + 78 * respirer(phase),
        bras: brasDansLEau(crawl, phase),
        brasDroit: brasDansLEau(crawl, phase + 0.5),
        ...battre(phase, { coups: 3, amplitude: 11, milieu: 10 }),
        ...jambes(phase),
      };
    },
    duree,
    images,
  );

const DOS_CRAWLE: Instant[] = [
  [0, 0.0, 0.53, -0.1, 1, 0.2, 0.3],
  [0.14, 0.16, 0.44, -0.24, 0.8, -0.3, -0.8],
  [0.28, 0.32, 0.12, -0.22, 0.4, -0.8, -0.9],
  [0.42, 0.24, -0.24, -0.2, 0.6, -0.4, -0.9],
  [0.54, 0.04, -0.56, -0.04, 0.8, 0, -0.6],
  [0.6, 0.0, -0.52, 0.2, 1, 0, 0],
  [0.66, -0.02, -0.4, 0.41, 1, 0, 0],
  [0.72, -0.02, -0.18, 0.54, 1, 0, 0],
  [0.78, -0.02, 0.07, 0.575, 1, 0, 0],
  [0.84, -0.02, 0.3, 0.49, 1, 0, 0],
  [0.9, -0.02, 0.45, 0.33, 1, 0, 0.1],
  [0.95, -0.01, 0.53, 0.12, 1, 0.1, 0.2],
];
const dosCrawle = auFilDuTour(DOS_CRAWLE);

const nagerSurLeDos = (): Cle[] =>
  surUnCycle(
    (phase) => {
      const roule = 22 * Math.cos(TOUR * (phase - 0.2));
      return {
        bassin: [0, SURFACE - 0.13, 0],
        penche: -86,
        dos: 2,
        tete: 8,
        roule: roule * 0.4,
        torsion: roule * 0.6,
        regard: -roule,
        bras: brasDansLEau(dosCrawle, phase, POUCES_VERS_LE_CIEL),
        brasDroit: brasDansLEau(dosCrawle, phase + 0.5, POUCES_VERS_LE_CIEL),
        ...battre(phase, { coups: 3, amplitude: 11, milieu: 5 }),
      };
    },
    2,
    20,
  );

const brasse = auFilDuTour([
  [0, -0.18, 0.55, 0.06, 0.8, 0.1, -0.5],
  [0.14, 0.12, 0.48, 0.16, 0.9, 0.3, -0.5],
  [0.27, 0.22, 0.26, 0.36, 1, 0.5, -0.3],
  [0.38, -0.08, 0.04, 0.38, 1, -0.4, -0.1],
  [0.48, -0.2, 0.14, 0.3, 0.8, -0.8, 0.1],
  [0.62, -0.19, 0.48, 0.14, 0.8, -0.3, 0],
  [0.74, -0.18, 0.56, 0.07, 0.8, 0.1, -0.5],
]);
const souffleDeBrasse = auFilDuTour([
  [0, 0],
  [0.18, 0.12],
  [0.38, 1],
  [0.48, 0.85],
  [0.64, 0.08],
  [0.8, 0],
]);
const CISEAU: Instant[] = [
  [0, 0.05, -1, 0.0, -0.03, -1, -0.04, -0.05, -1, 0.55],
  [0.34, 0.06, -1, 0.05, -0.02, -1, -0.2, -0.05, -1, 0.42],
  [0.46, 0.28, -0.82, 0.62, 0.05, -0.62, -0.78, 0.4, -0.5, -0.7],
  [0.54, 0.42, -0.72, 0.72, 0.16, -0.42, -0.9, 1, -0.1, -0.35],
  [0.62, 0.5, -0.88, 0.36, 0.5, -0.55, -0.72, 0.95, -0.2, 0.2],
  [0.7, 0.4, -1, 0.1, 0.1, -1, -0.2, 0.5, -0.85, 0.15],
  [0.8, 0.05, -1, 0.0, -0.03, -1, -0.04, -0.05, -1, 0.55],
];
const ciseau = auFilDuTour(CISEAU);

// WHY: tirer, respirer, pousser, glisser. Les bras finissent leur travail avant que les jambes ne
// commencent le leur, puis le corps reste long et profite de l'élan.
const nagerLaBrasse = (): Cle[] =>
  surUnCycle(
    (phase) => {
      const [leve] = souffleDeBrasse(phase);
      const axes = ciseau(phase);
      return {
        bassin: [0, SURFACE - 0.13 - 0.03 * leve, 0],
        penche: 88 - 14 * leve,
        dos: -4 - 20 * leve,
        tete: -8 - 12 * leve,
        bras: brasDansLEau(brasse, phase),
        jambe: {
          cuisse: axes.slice(0, 3) as Triplet,
          tibia: axes.slice(3, 6) as Triplet,
          pointe: axes.slice(6, 9) as Triplet,
          genou: [0.3, -0.2, 1],
          avecLeBassin: true,
        },
      };
    },
    2.4,
    22,
  );

const papillon = auFilDuTour([
  [0, 0.0, 0.53, 0.1, 0.9, 0.2, -0.6],
  [0.14, 0.14, 0.46, 0.22, 0.9, 0.5, -0.5],
  [0.27, 0.1, 0.2, 0.44, 1, 0.5, -0.3],
  [0.4, -0.12, -0.14, 0.42, 1, 0.1, -0.5],
  [0.52, 0.02, -0.52, 0.16, 0.7, 0, -1],
  [0.62, 0.3, -0.43, -0.08, 0.3, -0.2, -1],
  [0.74, 0.54, 0.0, -0.13, 0, -0.3, -1],
  [0.88, 0.32, 0.42, -0.07, 0.4, 0.2, -1],
]);

const RETARD = { thorax: 0, bassin: 0.14, genou: 0.24, pied: 0.32 };

// WHY: le papillon est une vague. La poitrine s'appuie, les hanches suivent, puis les genoux, puis les
// pieds, chacun avec un peu de retard. Deux battements par tour : un à l'entrée des mains, un à la fin
// de la poussée.
const nagerLePapillon = (): Cle[] =>
  surUnCycle(
    (phase) => {
      const onde = (retard: number) => Math.sin(2 * TOUR * (phase - retard));
      const souffle = Math.max(0, Math.cos(TOUR * (phase - 0.56))) ** 2;
      const cuisse = enRadians(3 + 13 * onde(RETARD.bassin));
      const tibia = cuisse - enRadians(20 + 20 * onde(RETARD.genou));
      const pied = tibia + enRadians(EXTENSION_DE_CHEVILLE - 9 * onde(RETARD.pied));
      return {
        bassin: [0, SURFACE - 0.12 + 0.04 * onde(RETARD.bassin + 0.1), 0],
        penche: 88 + 5 * onde(RETARD.thorax) - 6 * souffle,
        dos: -4 + 9 * onde(RETARD.thorax) - 10 * souffle,
        tete: -4 - 24 * souffle,
        bras: brasDansLEau(papillon, phase),
        jambe: {
          cuisse: [0.03, -Math.cos(cuisse), Math.sin(cuisse)],
          tibia: [-0.01, -Math.cos(tibia), Math.sin(tibia)],
          genou: [0, Math.sin(cuisse), Math.cos(cuisse)],
          pointe: [-0.05, -Math.cos(pied), Math.sin(pied)],
          avecLeBassin: true,
        },
      };
    },
    1.9,
    22,
  );

const PLANCHE: Decor[] = [
  {
    type: 'caisson',
    lieu: { os: 'mains', ecart: [0, -0.03, -0.07] },
    taille: [0.3, 0.036, 0.42],
    matiere: 'caoutchouc',
  },
];

const battreAvecLaPlanche = (): Cle[] =>
  surUnCycle(
    (phase) => ({
      bassin: [0, SURFACE - 0.13, 0],
      penche: 86,
      dos: -8,
      tete: -30,
      bras: {
        main: [0.11, SURFACE + 0.01, 1.03],
        coude: [1, 0.2, -0.2],
        prise: POUCES_VERS_LE_DEDANS,
        tendue: true,
      },
      ...battre(phase, { coups: 2, amplitude: 12, milieu: 11 }),
    }),
    1.1,
    16,
  );

const FLOTTEUR: Decor[] = [-0.055, 0.055].map((z) => ({
  type: 'tige',
  de: { os: 'cuisseBasG', ecart: [-0.04, -0.29, z], tourne: true },
  a: { os: 'cuisseBasD', ecart: [0.04, -0.29, z], tourne: true },
  rayon: 0.062,
  matiere: 'caoutchouc',
}));

export const NAGES = differer({
  crawl: () => ({ azimut: 58, continu: true, decor: [EAU], cles: nagerLeCrawl(() => ({}), 1.9) }),
  crawlSansLesJambes: () => ({
    azimut: 58,
    continu: true,
    decor: [EAU, ...FLOTTEUR],
    cles: nagerLeCrawl(() => ({ ...JAMBES_IMMOBILES, jambeDroite: undefined }), 2.2),
  }),
  battementsALaPlanche: () => ({
    azimut: 62,
    continu: true,
    decor: [EAU, ...PLANCHE],
    cles: battreAvecLaPlanche(),
  }),
  dosCrawle: () => ({ azimut: 62, continu: true, decor: [EAU], cles: nagerSurLeDos() }),
  brasse: () => ({ azimut: 58, continu: true, decor: [EAU], cles: nagerLaBrasse() }),
  papillon: () => ({ azimut: 58, continu: true, decor: [EAU], cles: nagerLePapillon() }),
});
