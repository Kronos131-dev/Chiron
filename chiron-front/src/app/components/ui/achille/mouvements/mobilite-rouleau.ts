import { differer } from '../differe';
import { Decor } from '../geste';
import { Jambe, Pose, Triplet } from '../pose';
import { Repetition, melanger, repeter, resoudre } from './appuis';
import { PRONATION, lEpaule, paumeAuSol } from './membres';
import {
  MAIN_SUR_LA_HANCHE,
  assis,
  chaise,
  debout,
  mainsDerriereLaTete,
  surLeBuste,
} from './postures';

const RAYON = 0.075;
const LONGUEUR = 0.36;
const POIGNET_DEVANT_LE_COUDE = 0.256;

const MASSER: Repetition = {
  aller: 2.6,
  retour: 2.6,
  enHaut: 0.9,
  enBas: 0.9,
  effortAller: 'passage',
  effortRetour: 'passage',
};

const rouleau = (axe: Triplet, rayon = RAYON): Decor[] => {
  const bout = (part: number): Triplet => axe.map((valeur) => valeur * part) as Triplet;
  const cylindre = (part: number, epaisseur: number, matiere: 'cuir' | 'toile'): Decor => ({
    type: 'tige',
    de: { os: 'objet', ecart: bout(-part) },
    a: { os: 'objet', ecart: bout(part) },
    rayon: epaisseur,
    matiere,
  });
  return [cylindre(1, rayon, 'cuir'), cylindre(1.004, rayon * 0.45, 'toile')];
};
const EN_TRAVERS = rouleau([LONGUEUR / 2, 0, 0]);
const DANS_L_AXE = rouleau([0, 0, LONGUEUR / 2]);

// WHY: un rouleau roule sous le corps sans glisser. Il avance donc deux fois moins que lui, et c'est ce
// décalage qui promène la pression d'un bout à l'autre du muscle.
const masser = (
  corps: (decalage: number) => Pose,
  course: number,
  lieu: (avance: number) => Triplet,
  tempo: Repetition = MASSER,
) =>
  repeter((part) => {
    const decalage = melanger(-course, course, part);
    return { ...corps(decalage), objet: lieu(decalage / 2), vol: 1 };
  }, tempo);

const surLesAvantBras = (appui: Omit<Pose, 'bras' | 'penche'>, coudeZ: number): Pose => {
  const avance = appui.bassin[2] + 0.52 - coudeZ;
  const hauteur = 0.045 + Math.sqrt(0.254 ** 2 - Math.min(0.2, Math.abs(avance)) ** 2);
  const penche = resoudre((degres) => lEpaule({ ...appui, penche: degres })[1] - hauteur, 60, 110);
  return {
    ...appui,
    penche,
    bras: {
      main: [0.22, 0.045, coudeZ + POIGNET_DEVANT_LE_COUDE],
      coude: [0.3, -1, -0.3],
      paume: [0, 0, 1],
    },
  };
};

const POINTE_DE_PIED_AU_SOL: Triplet = [0, -1, -0.35];
const quadriceps = (z: number): Pose =>
  surLesAvantBras(
    {
      bassin: [0, 0.255, z],
      dos: -8,
      tete: -14,
      jambe: {
        cuisse: [0.03, -0.05, -1],
        tibia: [0, 0.02, -1],
        genou: [0, -1, 0],
        pointe: [0, -0.5, -1],
      },
      jambeDroite: {
        cuisse: [0.12, -0.14, -1],
        tibia: [0.02, -0.12, -1],
        genou: [0, -1, 0],
        pointe: POINTE_DE_PIED_AU_SOL,
      },
    },
    0.52,
  );

const adducteurs = (x: number): Pose =>
  surLesAvantBras(
    {
      bassin: [x, 0.235, 0],
      dos: -8,
      tete: -14,
      jambe: {
        cuisse: [1, -0.03, 0.22],
        tibia: [0.12, -0.08, -1],
        genou: [1, 0, 0.3],
        pointe: [1, -0.15, -0.2],
      },
      jambeDroite: {
        cuisse: [0.06, -0.13, -1],
        tibia: [0.02, -0.11, -1],
        genou: [0, -1, 0],
        pointe: POINTE_DE_PIED_AU_SOL,
      },
    },
    0.52,
  );

const enAppuiArriere = (penche: number, bassin: Triplet, mainZ: number): Omit<Pose, 'jambe'> => ({
  bassin,
  penche,
  dos: 6,
  tete: 22,
  bras: { main: [0.29, 0.045, mainZ], coude: [0.5, 0.1, -1], ...paumeAuSol([0.5, -1]) },
});
const jambeCroiseePardessus = (haut: number): Pick<Pose, 'jambe' | 'jambeDroite'> => ({
  jambe: {
    cuisse: [0.02, haut, 1],
    tibia: [0, haut, 1],
    genou: [0, 1, 0],
    pointe: [0.05, 0.9, 0.35],
  },
  jambeDroite: {
    cuisse: [-0.08, haut + 0.17, 1],
    tibia: [-0.3, haut - 0.02, 1],
    genou: [-0.2, 1, 0],
    pointe: [-0.1, 0.9, 0.4],
  },
});

interface Flanc {
  bassin: number;
  roulis: number;
  coude: number;
  x: number;
}
const surLeCote = ({ bassin, roulis, coude, x }: Flanc): Omit<Pose, 'jambe'> => ({
  bassin: [x, bassin, 0],
  roulis,
  flanc: -4,
  oreille: -10,
  bras: MAIN_SUR_LA_HANCHE,
  brasDroit: {
    main: [coude, 0.045, POIGNET_DEVANT_LE_COUDE - 0.02],
    coude: [0, -1, -0.3],
    paume: [0, 0, 1],
  },
});
const jambeEnLong = (sens: 1 | -1, chute: number): Jambe => ({
  cuisse: [sens, chute, 0.02],
  tibia: [sens, chute, 0],
  genou: [0, 0, 1],
  pointe: [sens * 0.35, 0.05, 1],
});

const tenseurDuFasciaLata = (x: number): Pose => ({
  ...surLeCote({ bassin: 0.32, roulis: 65, coude: 0.59, x }),
  jambe: { pied: [0.3, 0, 0.27], ouverture: -10, genou: [0.2, 1, 0.8] },
  jambeDroite: jambeEnLong(-1, -0.06),
});

const peroniers = (x: number): Pose => ({
  ...surLeCote({ bassin: 0.375, roulis: 71, coude: 0.6, x }),
  jambe: jambeEnLong(1, -0.225),
  jambeDroite: jambeEnLong(-1, -0.14),
});

const brachial = (x: number): Pose => ({
  bassin: [x, 0.27, 0],
  roulis: 69,
  oreille: -14,
  bras: MAIN_SUR_LA_HANCHE,
  brasDroit: { bras: [-1, 0.02, 0.12], avant: [-0.2, -0.62, 0.8], paume: [0, -0.1, 1] },
  jambe: jambeEnLong(1, -0.2),
  jambeDroite: jambeEnLong(-1, -0.15),
});

const grandDorsal = (x: number): Pose => ({
  bassin: [x, 0.17, 0],
  roulis: 66,
  roule: 22,
  oreille: -8,
  bras: MAIN_SUR_LA_HANCHE,
  brasDroit: { bras: [1, 0.05, -0.12], avant: [1, -0.1, 0.2], paume: [1, -0.05, 0.2] },
  jambe: { pied: [0.42, 0, 0.2], genou: [0.2, 1, 0.5] },
  jambeDroite: {
    cuisse: [-0.8, -0.06, 0.6],
    tibia: [-0.7, -0.03, -0.75],
    genou: [-0.4, 0, 1],
    pointe: [-1, -0.1, 0.1],
  },
});

const BRAS_CROISES = surLeBuste([-0.12, 1.31, 0.22], [1, -0.4, 0.4], [0.6, 0.5, 0.3]);
const PIEDS_AU_SOL: Jambe = { pied: [0.16, 0, 0.56], genou: [0.1, 1, 0.2] };

const rhomboides = (z: number): Pose => ({
  bassin: [0, 0.27, z],
  penche: -90,
  dos: 6,
  tete: 22,
  omoplates: -14,
  bras: BRAS_CROISES,
  jambe: PIEDS_AU_SOL,
});

const lombaires = (z: number): Pose => ({
  bassin: [0, 0.225, z],
  penche: -62,
  roulis: 9,
  dos: 16,
  tete: 10,
  omoplates: -12,
  bras: BRAS_CROISES,
  jambe: PIEDS_AU_SOL,
});

const extensionThoracique = (part: number): Pose => ({
  bassin: [0, 0.115, 0],
  penche: melanger(-60, -66, part),
  dos: melanger(20, -26, part),
  tete: melanger(12, -6, part),
  bras: mainsDerriereLaTete([1, 0.2, 0.1]),
  jambe: { pied: [0.15, 0, 0.47], genou: [0.1, 1, 0.3] },
  objet: [0, RAYON, -0.33],
  vol: 1,
});

const fessier = (z: number): Pose => ({
  bassin: [0, 0.262, z],
  penche: -42,
  roulis: -20,
  dos: 10,
  tete: 20,
  bras: { main: [0.42, 0.045, -0.44], coude: [0.6, 0, -1], ...paumeAuSol([0.4, -1]) },
  brasDroit: { main: [0.1, 0.6, 0.16], coude: [0.8, -0.6, 0], paume: [-1, 0.1, 0.5] },
  jambe: {
    cuisse: [0.62, 0.32, 0.72],
    tibia: [-1, 0.36, 0.1],
    genou: [1, 0.6, 0.6],
    pointe: [-0.5, 0.2, 1],
  },
  jambeDroite: { pied: [0.13, 0, 0.5], genou: [0.05, 1, 0.3] },
});

const BATON_DE_MASSAGE: Decor[] = [
  { type: 'tige', de: { os: 'mainG' }, a: { os: 'mainD' }, rayon: 0.011, matiere: 'acier' },
  ...([-1, 1] as const).map(
    (cote): Decor => ({
      type: 'tige',
      de: { os: cote > 0 ? 'mainG' : 'mainD', ecart: [cote * 0.05, 0, 0] },
      a: { os: cote > 0 ? 'mainG' : 'mainD', ecart: [cote * -0.05, 0, 0] },
      rayon: 0.019,
      matiere: 'cuir',
    }),
  ),
  {
    type: 'tige',
    de: { os: 'mains', ecart: [-0.16, 0, 0] },
    a: { os: 'mains', ecart: [0.16, 0, 0] },
    rayon: 0.026,
    matiere: 'cuir',
  },
];

const nuque = (part: number): Pose =>
  debout({
    tete: melanger(20, 8, part),
    bras: surLeBuste([0.33, melanger(1.59, 1.5, part), -0.085], [1, -0.7, 0.4], PRONATION),
  });

const TIBIA_DE_FACE = { genou: [0.44, 0.345], cheville: [0.1, 0.5], devant: [0.045, 0.045] };
const tibias = (part: number): Pose => {
  const { genou, cheville, devant } = TIBIA_DE_FACE;
  const lieu = [0, 1].map(
    (axe) => melanger(genou[axe], cheville[axe], melanger(0.14, 0.82, part)) + devant[axe],
  );
  return {
    bassin: [0, 0.115, -0.04],
    penche: melanger(-2, 16, part),
    dos: melanger(14, 30, part),
    tete: melanger(6, -4, part),
    bras: { main: [0.28, lieu[0], lieu[1]], coude: [1, 0.1, -0.3], prise: PRONATION },
    jambe: { pied: [0.12, 0, 0.5], genou: [0.02, 1, 0.2] },
  };
};

const TUBE = 0.032;
const voutePlantaire = (z: number): Pose =>
  assis({
    bassin: [0, 0.53, 0],
    penche: 6,
    dos: 8,
    tete: 10,
    bras: { main: [0.14, 0.6, 0.27], coude: [1, 0, -0.4], paume: [-0.2, -0.2, 1] },
    jambe: { pied: [0.13, 2 * TUBE - 0.012, 0.36 + z], talon: -z * 60, genou: [0.1, 1, 0.5] },
    jambeDroite: { pied: [0.15, 0, 0.34], genou: [0.1, 1, 0.5] },
  });

export const ROULEAU = differer({
  massageDesQuadriceps: () => ({
    azimut: 68,
    decor: rouleau([LONGUEUR / 2, 0, 0]),
    cles: masser(quadriceps, 0.13, (z) => [0.15, RAYON, z - 0.21]),
  }),
  massageDesAdducteurs: () => ({
    azimut: 28,
    decor: DANS_L_AXE,
    cles: masser(adducteurs, 0.08, (x) => [x + 0.29, RAYON, 0.03]),
  }),
  massageDesMollets: () => ({
    azimut: 66,
    decor: EN_TRAVERS,
    cles: masser(
      (z) => ({ ...enAppuiArriere(-49, [0, 0.19, z], -0.4), ...jambeCroiseePardessus(0.03) }),
      0.1,
      (z) => [0.08, RAYON, z + 0.6],
    ),
  }),
  massageDesIschios: () => ({
    azimut: 66,
    decor: EN_TRAVERS,
    cles: masser(
      (z) => ({ ...enAppuiArriere(-54, [0, 0.24, z], -0.43), ...jambeCroiseePardessus(0) }),
      0.1,
      (z) => [0.08, RAYON, z + 0.22],
    ),
  }),
  massageDeLaBandeletteIliotibiale: () => ({
    azimut: 14,
    decor: DANS_L_AXE,
    cles: masser(tenseurDuFasciaLata, 0.1, (x) => [x + 0.24, RAYON, 0]),
  }),
  massageDesPeroniers: () => ({
    azimut: 14,
    decor: DANS_L_AXE,
    cles: masser(peroniers, 0.09, (x) => [x + 0.64, RAYON, 0]),
  }),
  massageDuBrachial: () => ({
    azimut: 14,
    decor: DANS_L_AXE,
    cles: masser(brachial, 0.04, (x) => [x - 0.45, RAYON, 0]),
  }),
  massageDuGrandDorsal: () => ({
    azimut: 14,
    decor: DANS_L_AXE,
    cles: masser(grandDorsal, 0.05, (x) => [x - 0.36, RAYON, 0]),
  }),
  massageDuHautDuDos: () => ({
    azimut: 72,
    decor: EN_TRAVERS,
    cles: masser(rhomboides, 0.08, (z) => [0, RAYON, z - 0.38]),
  }),
  massageDuBasDuDos: () => ({
    azimut: 72,
    decor: EN_TRAVERS,
    cles: masser(lombaires, 0.05, (z) => [0, RAYON, z - 0.12]),
  }),
  extensionThoraciqueAuRouleau: () => ({
    azimut: 76,
    decor: EN_TRAVERS,
    cles: repeter(extensionThoracique, { ...MASSER, aller: 2, retour: 1.8 }),
  }),
  massageDuFessier: () => ({
    azimut: 40,
    decor: EN_TRAVERS,
    cles: masser(fessier, 0.05, (z) => [0.04, RAYON, z - 0.02]),
  }),
  massageDeLaNuque: () => ({ azimut: 140, decor: BATON_DE_MASSAGE, cles: repeter(nuque, MASSER) }),
  massageDesTibias: () => ({ azimut: 52, decor: BATON_DE_MASSAGE, cles: repeter(tibias, MASSER) }),
  massageDeLaVoutePlantaire: () => ({
    azimut: 60,
    decor: [...chaise(0, -0.02), ...rouleau([0.07, 0, 0], TUBE)],
    cles: masser(voutePlantaire, 0.06, (z) => [0.13, TUBE, z + 0.4]),
  }),
});
