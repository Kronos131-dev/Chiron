import { differer } from '../differe';
import { Cle, Decor, Passage } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { Repetition, jalonner, melanger, repeter, selon, surLeThorax, surLesPieds } from './appuis';
import { assisA } from './bancs';
import {
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  balancier,
  brasPendants,
  coudeSous,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
  plierLeCoude,
} from './membres';
import { MAIN_LIBRE } from './postures';
import { PAS_ARRIERE, PAS_AVANT, marcher } from './tronc';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const PIEDS = { ecart: 0.21, ouverture: 16 };
export const ECART_DES_CHARGES = 0.22;

export const flechi = (cuisse: number, penche: number): Appui => ({
  ...surLesPieds({ ...PIEDS, tibia: 3 + cuisse * 0.24, cuisse }),
  penche,
  dos: -3,
  tete: -penche * 0.35,
});

export const chargesEntreLesPieds = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ...PIEDS,
      tibia: selon(part, 16, 9, 4, 0),
      cuisse: selon(part, 82, 56, 24, 1),
      resserre: 6 * part,
      talon: selon(part, 0, 0, 4, 28),
    }),
    penche: selon(part, 52, 44, 18, -4),
    dos: -3,
    haussement: selon(part, 0, 0, 4, 15),
    tete: selon(part, -14, -10, -4, 2),
  };
  const pendue = brasPendants(appui, ECART_DES_CHARGES, selon(part, 0.09, 0.1, 0.13, 0.16));
  return {
    ...appui,
    bras: {
      main: [pendue[0], pendue[1] + 0.2 * Math.max(0, part - 0.72), pendue[2]],
      coude: [0.6, 0.5 * part, -1],
      prise: POUCES_DEVANT,
    },
  };
};

const AU_CREUX_DES_EPAULES: Triplet = [0.24, 1.455, 0.13];
export const auRack = (appui: Appui): Pose => {
  const [x, y, z] = AU_CREUX_DES_EPAULES;
  return {
    ...appui,
    haussement: 2,
    bras: {
      main: [x, ...surLeThorax(appui, [y - 1.2322, z + 0.0069])],
      coude: [0.35, -1, 0.45],
      prise: PAUMES_FACE_A_FACE,
    },
  };
};

export const auDessusDeLEpaule = (appui: Appui, ecart = 0.27): Pose => {
  const pose = { ...appui, haussement: 6 };
  const [epauleX, epauleY, epauleZ] = lEpaule(pose, 1);
  const devant = epauleZ + 0.02;
  return {
    ...pose,
    bras: {
      main: [ecart, hauteurBrasTendus([epauleX, epauleY, epauleZ], ecart, devant), devant],
      coude: [1, 0, -0.2],
      prise: PAUMES_FACE_A_FACE,
    },
  };
};

export const RECU_FLECHI = flechi(34, 9);
export const DEBOUT_RELACHE = flechi(2, 0);

export const monter = (chemin: Chemin): Cle => ({
  duree: 0.62,
  effort: 'explosif',
  par: jalonner(chemin),
  pose: chemin(1),
});

// WHY: une charge à une main frôle le corps en montant. Le coude reste au-dessus de la main jusqu'à la
// poitrine, puis la main tourne autour de la charge : c'est ce qui évite le choc sur l'avant-bras.
const contournerLaCharge = (depart: Pose, arrivee: Pose, hauteurs: number[]): Passage[] =>
  hauteurs.map((hauteur, rang) => {
    const part = (rang + 1) / (hauteurs.length + 1);
    return {
      part,
      pose: {
        ...arrivee,
        bassin: melangerLesAxes(depart.bassin, arrivee.bassin, part),
        penche: melanger(depart.penche ?? 0, arrivee.penche ?? 0, part),
        haussement: melanger(depart.haussement ?? 0, arrivee.haussement ?? 0, part),
        bras: {
          main: [ECART_DES_CHARGES + 0.02, hauteur, 0.23],
          coude: melangerLesAxes([1, 0.6, -0.4], [0.4, -1, 0.3], part),
          prise: melangerLesAxes(POUCES_DEVANT, PAUMES_FACE_A_FACE, part),
        },
        jambe: { ...arrivee.jambe, talon: melanger(18, 0, part) },
      },
    };
  });

export const recevoir = (depart: Pose, arrivee: Pose, hauteurs: number[]): Cle => ({
  duree: 0.38,
  pause: 0.12,
  effort: 'explosif',
  suite: true,
  par: contournerLaCharge(depart, arrivee, hauteurs),
  pose: arrivee,
});

export const redescendre = (depuis: Pose, hauteurs: number[]): Cle => {
  const bas = chargesEntreLesPieds(0);
  return {
    duree: 1.25,
    pause: 0.25,
    effort: 'excentrique',
    par: [
      ...hauteurs.map((hauteur, rang) => ({
        part: (0.5 * (rang + 1)) / (hauteurs.length + 1),
        pose: {
          ...DEBOUT_RELACHE,
          haussement: depuis.haussement,
          bras: {
            main: [ECART_DES_CHARGES + 0.03, hauteur, 0.26] as Triplet,
            coude: [0.7, -0.4, -0.8] as Triplet,
            prise: PAUMES_FACE_A_FACE,
          },
        },
      })),
      { part: 0.5, pose: chargesEntreLesPieds(0.8) },
      { part: 0.75, pose: chargesEntreLesPieds(0.4) },
    ],
    pose: bas,
  };
};

export const VERS_LE_RACK = [1.16, 1.32];
export const VERS_LE_ZENITH = [1.25, 1.62, 1.86];

export function epauler(): Cle[] {
  const debout = auRack(DEBOUT_RELACHE);
  return [
    redescendre(debout, [1.2, 0.95]),
    monter(chargesEntreLesPieds),
    recevoir(chargesEntreLesPieds(1), auRack(RECU_FLECHI), VERS_LE_RACK),
    { duree: 0.55, pause: 0.45, effort: 'concentrique', pose: debout },
  ];
}

const pousserAuDessus = (part: number): Pose => {
  const depart = auRack(DEBOUT_RELACHE);
  const arrivee = auDessusDeLEpaule(DEBOUT_RELACHE);
  const appui: Appui = {
    ...DEBOUT_RELACHE,
    haussement: melanger(depart.haussement ?? 0, arrivee.haussement ?? 0, part),
  };
  const main = melangerLesAxes(depart.bras.main!, arrivee.bras.main!, part);
  return {
    ...appui,
    bras: {
      main,
      coude: coudeSous(main, lEpaule(appui, melanger(-0.6, 1, part)), [0, 1, 0.05]),
      prise: PAUMES_FACE_A_FACE,
    },
  };
};

const epaulerEtPousser = (): Cle[] => [
  ...epauler(),
  {
    duree: 1.05,
    pause: 0.4,
    effort: 'concentrique',
    par: jalonner(pousserAuDessus),
    pose: pousserAuDessus(1),
  },
  {
    duree: 1.2,
    pause: 0.1,
    effort: 'excentrique',
    par: jalonner((part) => pousserAuDessus(1 - part)),
    pose: pousserAuDessus(0),
  },
];

export const arracher = (): Cle[] => {
  const recu = auDessusDeLEpaule(RECU_FLECHI);
  const debout = auDessusDeLEpaule(DEBOUT_RELACHE);
  return [
    redescendre(debout, [1.75, 1.35, 0.98]),
    monter(chargesEntreLesPieds),
    recevoir(chargesEntreLesPieds(1), recu, VERS_LE_ZENITH),
    { duree: 0.6, pause: 0.5, effort: 'concentrique', pose: debout },
  ];
};

export const aUneMain = (cles: Cle[]): Cle[] =>
  cles.map((cle) => ({
    ...cle,
    pose: { ...cle.pose, brasDroit: MAIN_LIBRE },
    ...(cle.par && {
      par: cle.par.map(({ part, pose }) => ({ part, pose: { ...pose, brasDroit: MAIN_LIBRE } })),
    }),
  }));

const thrusterAuxHalteres = (part: number): Pose => {
  const jambes = Math.min(1, part / 0.68);
  const appui = flechi(melanger(98, 2, jambes), melanger(16, 0, jambes));
  const pousse = Math.max(0, (part - 0.6) / 0.4);
  const depart = auRack(appui);
  if (!pousse) return depart;
  const arrivee = auDessusDeLEpaule(appui);
  const main = melangerLesAxes(depart.bras.main!, arrivee.bras.main!, pousse);
  return {
    ...appui,
    haussement: melanger(2, 6, pousse),
    bras: {
      main,
      coude: coudeSous(main, lEpaule(appui, melanger(-0.6, 1, pousse)), [0, 1, 0.05]),
      prise: PAUMES_FACE_A_FACE,
    },
  };
};

const TEMPO_DU_THRUSTER: Repetition = {
  aller: 1.1,
  retour: 1.6,
  enBas: 0.1,
  enHaut: 0.35,
  paliers: 9,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};

const LARGEUR_DU_BALLON = 0.13;

// WHY: le ballon part de derrière la tête et ce sont les abdominaux qui le claquent au sol. Les
// hanches reculent, le dos s'enroule un peu, les bras finissent près des pieds.
const claquerAuSol = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ecart: 0.17,
      ouverture: 12,
      tibia: selon(part, 0, 3, 10, 17),
      cuisse: selon(part, 1, 12, 40, 66),
      talon: selon(part, 26, 10, 0, 0),
    }),
    penche: selon(part, -5, 16, 42, 56),
    dos: selon(part, -8, 8, 18, 22),
    haussement: selon(part, 8, 4, 0, 0),
    tete: selon(part, 4, -4, -10, -12),
  };
  return {
    ...appui,
    bras: {
      main: balancier(appui, LARGEUR_DU_BALLON, selon(part, 184, 128, 66, 22), 0.555),
      coude: [1, 0.2, -0.3],
      prise: melangerLesAxes(PAUMES_FACE_A_FACE, POUCES_DEVANT, part),
    },
  };
};

const lancerAuMur = (part: number): Pose => {
  const jambes = Math.min(1, part / 0.7);
  const appui: Appui = {
    ...flechi(melanger(100, 1, jambes), melanger(18, 0, jambes)),
    ...(part > 0.7 && {
      ...surLesPieds({ ...PIEDS, tibia: 0, cuisse: 1, talon: melanger(0, 26, (part - 0.7) / 0.3) }),
    }),
  };
  const pousse = Math.max(0, (part - 0.55) / 0.45);
  const contre: Triplet = [LARGEUR_DU_BALLON, ...surLeThorax(appui, [0.1, 0.28])];
  const epaule = lEpaule(appui, melanger(-0.4, 1, pousse));
  const zenith: Triplet = [LARGEUR_DU_BALLON, epaule[1] + 0.53, epaule[2] + 0.2];
  const main = melangerLesAxes(contre, zenith, pousse);
  return {
    ...appui,
    haussement: 6 * pousse,
    bras: {
      main,
      coude: melangerLesAxes([0.5, -1, 0.2], [1, -0.2, 0.2], pousse),
      prise: melangerLesAxes(POUCES_EN_HAUT, PAUMES_FACE_A_FACE, pousse),
    },
  };
};

const SIEGE_DU_RAMEUR = 0.325;
const CHARIOT_DU_RAMEUR: Decor = {
  type: 'caisson',
  lieu: { os: 'bassin', ecart: [0, SIEGE_DU_RAMEUR - 0.018 - assisA(SIEGE_DU_RAMEUR), 0] },
  taille: [0.3, 0.036, 0.24],
  matiere: 'cuir',
};
const CALE_PIEDS: Jambe = { pied: [0.13, 0.2, 0.6], talon: -45, genou: [0.6, 1, 0.1] };
const VOLANT: Triplet = [0, 0.6, 1.38];

interface CoupDeRame {
  assise: number;
  buste: number;
  dos: number;
  tire: number;
}

// WHY: jambes, buste, bras à la traction ; bras, buste, jambes au retour. L'ordre fait le coup de
// rame, et la poignée file droit vers le volant du début à la fin.
const ramer = ({ assise, buste, dos, tire }: CoupDeRame): Pose => {
  const appui: Appui = {
    bassin: [0, assisA(SIEGE_DU_RAMEUR), assise],
    penche: buste,
    dos,
    tete: -buste * 0.5,
    omoplates: melanger(-10, 12, tire),
    jambe: CALE_PIEDS,
  };
  const [, epauleY, epauleZ] = lEpaule(appui);
  const angle = (Math.atan2(VOLANT[2] - epauleZ, epauleY - VOLANT[1]) * 180) / Math.PI;
  const tendue = balancier(appui, 0.18, angle);
  const contreLeVentre: Triplet = [0.18, ...surLeThorax(appui, [-0.05, 0.2])];
  const main = melangerLesAxes(tendue, contreLeVentre, tire);
  return {
    ...appui,
    bras: { main, coude: melangerLesAxes([1, -0.4, 0], [0.5, -0.2, -1], tire), prise: PRONATION },
  };
};

const coupDeRame: CoupDeRame[] = [
  { assise: 0.2, buste: 27, dos: 6, tire: 0 },
  { assise: 0.08, buste: 24, dos: 5, tire: 0 },
  { assise: -0.12, buste: 14, dos: 3, tire: 0.05 },
  { assise: -0.2, buste: -8, dos: 1, tire: 0.5 },
  { assise: -0.21, buste: -18, dos: 0, tire: 1 },
  { assise: -0.21, buste: -10, dos: 2, tire: 0.4 },
  { assise: -0.2, buste: 16, dos: 5, tire: 0 },
  { assise: -0.02, buste: 24, dos: 6, tire: 0 },
];
const [ATTAQUE, POUSSEE_1, POUSSEE_2, POUSSEE_3, DEGAGE, RETOUR_1, RETOUR_2, RETOUR_3] =
  coupDeRame.map(ramer);

const SKIER: Repetition = {
  aller: 0.8,
  retour: 1,
  paliers: 5,
  effortAller: 'explosif',
  effortRetour: 'passage',
};
const tirerSurLesPoignees = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ecart: 0.13,
      ouverture: 8,
      tibia: selon(part, 0, 4, 10, 13),
      cuisse: selon(part, 1, 12, 32, 42),
      talon: selon(part, 14, 4, 0, 0),
    }),
    penche: selon(part, 2, 18, 38, 46),
    dos: selon(part, -4, 6, 14, 16),
    haussement: selon(part, 8, 2, -4, -4),
    tete: selon(part, 0, -6, -10, -10),
  };
  return {
    ...appui,
    bras: plierLeCoude(appui, {
      bras: melangerLesAxes([0, 0.75, 0.75], [0, -0.95, -0.35], selon(part, 0, 0.42, 0.78, 1)),
      flexion: selon(part, 32, 62, 40, 14),
      vers: [0, 1, 0.6],
      ecart: selon(part, 0.2, 0.22, 0.28, 0.29),
      prise: melangerLesAxes(PAUMES_FACE_A_FACE, POUCES_EN_HAUT, part),
    }),
  };
};

const PENTE = 0.14;
const TAPIS_AU_CENTRE = 0.095;
const CHEVILLE_AUX_ORTEILS = 0.142;
const DU_TALON_AUX_ORTEILS = 0.19;

const auPas = (gauche: Jambe, droite: Jambe, reste: Partial<Pose>): Pose => ({
  ...marcher(gauche, droite),
  ...reste,
});
const orteilsLeves = ({ talon = 0 }: Jambe): number =>
  DU_TALON_AUX_ORTEILS * Math.sin((Math.PI / 180) * Math.max(0, -talon));
const surTapis = (jambe: Jambe): Jambe => ({
  ...jambe,
  pied: [
    jambe.pied![0],
    TAPIS_AU_CENTRE +
      jambe.pied![1] +
      orteilsLeves(jambe) +
      (jambe.pied![2] + CHEVILLE_AUX_ORTEILS) * PENTE,
    jambe.pied![2],
  ],
  talon: (jambe.talon ?? 0) - 8,
});

export const BRAS_AVANT: Bras = {
  bras: [0.18, -1, 0.35],
  avant: [0, -0.8, 0.85],
  paume: [0, -0.9, 0.7],
};
export const BRAS_ARRIERE: Bras = {
  bras: [0.2, -1, -0.42],
  avant: [0, -1, 0.12],
  paume: [0, -1, 0.1],
};

const PIED_QUI_PASSE: Jambe = { pied: [0.09, 0.09, -0.08], talon: 22, genou: [0.05, 0, 1] };
const PIED_D_APPUI: Jambe = { pied: [0.09, 0, -0.04], genou: [0.05, 0, 1] };

interface Pas {
  duree?: number;
  hauteur?: number;
  reste?: (cote: 1 | -1, enDouble: boolean) => Partial<Pose>;
  sol?: (jambe: Jambe) => Jambe;
}

// WHY: un pas, c'est quatre temps : double appui, puis la jambe libre passe pendant que le corps
// monte de deux centimètres sur la jambe d'appui, et l'autre côté recommence.
export const enMarchant = ({
  duree = 0.55,
  hauteur = 0,
  reste = () => ({}),
  sol = (jambe) => jambe,
}: Pas = {}): Cle[] =>
  ([1, -1] as const).flatMap<Cle>((cote) => {
    const [avant, arriere] = cote > 0 ? [PAS_AVANT, PAS_ARRIERE] : [PAS_ARRIERE, PAS_AVANT];
    const [appui, libre] =
      cote > 0 ? [PIED_D_APPUI, PIED_QUI_PASSE] : [PIED_QUI_PASSE, PIED_D_APPUI];
    return [
      {
        duree: duree / 2,
        pose: auPas(sol(avant), sol(arriere), {
          bassin: [0, 0.865 + hauteur, 0],
          torsion: cote * -4,
          ...reste(cote, true),
        }),
      },
      {
        duree: duree / 2,
        pose: auPas(sol(appui), sol(libre), {
          bassin: [cote * 0.025, 0.895 + hauteur, 0],
          ...reste(cote, false),
        }),
      },
    ];
  });

export const balancerLesBras = (cote: 1 | -1, enDouble: boolean): Partial<Pose> => {
  if (!enDouble) {
    const milieu: Bras = { bras: [0.18, -1, 0], avant: [0, -1, 0.5], paume: [0, -0.8, 0.8] };
    return { bras: milieu, brasDroit: milieu };
  }
  return cote > 0
    ? { bras: BRAS_ARRIERE, brasDroit: BRAS_AVANT }
    : { bras: BRAS_AVANT, brasDroit: BRAS_ARRIERE };
};

export const CHARGES_LE_LONG_DU_CORPS: Bras = {
  bras: [0.2, -1, 0],
  avant: [0.06, -1, 0.05],
  prise: POUCES_DEVANT,
};
const POIGNEES_HEXAGONALES: Bras = {
  bras: [0.24, -1, 0],
  avant: [0.14, -1, 0.05],
  prise: POUCES_DEVANT,
};
const BRAS_LIBRE_ECARTE: Bras = {
  bras: [0.3, -1, 0],
  avant: [0.12, -1, 0.2],
  paume: [0, -1, 0.1],
};

const MAIN_AVANCEE: Bras = { main: [0.22, 0.045, 0.6], coude: [0.7, 0, -1], paume: [0, 0, 1] };
const MAIN_RECULEE: Bras = { main: [0.22, 0.045, 0.36], coude: [0.7, 0, -1], paume: [0, 0, 1] };
const MAIN_EN_VOL: Bras = { main: [0.22, 0.11, 0.48], coude: [0.7, 0, -1], paume: [0, -0.2, 1] };
const PIED_AVANCE: Jambe = { pied: [0.14, 0, -0.28], talon: 62, genou: [0.3, 0, 1] };
const PIED_RECULE: Jambe = { pied: [0.14, 0, -0.54], talon: 62, genou: [0.2, 0, 1] };
const PIED_EN_VOL: Jambe = { pied: [0.14, 0.06, -0.41], talon: 62, genou: [0.25, 0, 1] };
export const A_QUATRE_PATTES = {
  bassin: [0, 0.585, -0.02] as Triplet,
  penche: 99,
  dos: -2,
  tete: -16,
};

// WHY: main et pied opposés avancent ensemble, genoux à quelques centimètres du sol. Le dos reste une
// table : si les hanches se balancent, le gainage a lâché.
export const marcherCommeUnOurs = (): Cle[] =>
  ([1, -1] as const).flatMap<Cle>((cote) => {
    const pose = (a: Partial<Pose>, b: Partial<Pose>) => ({
      ...A_QUATRE_PATTES,
      ...(cote > 0 ? a : b),
    });
    return [
      {
        duree: 0.35,
        pose: pose(
          {
            bras: MAIN_AVANCEE,
            brasDroit: MAIN_RECULEE,
            jambe: PIED_RECULE,
            jambeDroite: PIED_AVANCE,
          },
          {
            bras: MAIN_RECULEE,
            brasDroit: MAIN_AVANCEE,
            jambe: PIED_AVANCE,
            jambeDroite: PIED_RECULE,
          },
        ) as Pose,
      },
      {
        duree: 0.35,
        pose: pose(
          {
            bras: { ...MAIN_AVANCEE, main: [0.22, 0.045, 0.51] },
            brasDroit: MAIN_EN_VOL,
            jambe: PIED_EN_VOL,
            jambeDroite: { ...PIED_AVANCE, pied: [0.14, 0, -0.41] },
          },
          {
            bras: MAIN_EN_VOL,
            brasDroit: { ...MAIN_AVANCEE, main: [0.22, 0.045, 0.51] },
            jambe: { ...PIED_AVANCE, pied: [0.14, 0, -0.41] },
            jambeDroite: PIED_EN_VOL,
          },
        ) as Pose,
      },
    ];
  });

export const ELANS = differer({
  epauleCharges: () => ({ porte: 'mains', azimut: 50, cles: epauler() }),
  epauleUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(epauler()) }),
  epauleDeveloppeCharges: () => ({ porte: 'mains', azimut: 50, cles: epaulerEtPousser() }),
  epauleDeveloppeUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(epaulerEtPousser()) }),
  arracheUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(arracher()) }),
  thrusterHalteres: () => ({
    porte: 'mains',
    azimut: 52,
    cles: repeter(thrusterAuxHalteres, TEMPO_DU_THRUSTER),
  }),
  lancerAuSol: () => ({
    porte: 'jointes',
    azimut: 64,
    cles: repeter(claquerAuSol, {
      aller: 0.45,
      retour: 1,
      enBas: 0.15,
      enHaut: 0.35,
      effortAller: 'explosif',
      effortRetour: 'passage',
    }),
  }),
  lancerAuMur: () => ({
    porte: 'jointes',
    azimut: 52,
    cles: repeter(lancerAuMur, TEMPO_DU_THRUSTER),
  }),
  rameur: () => ({
    porte: 'mains',
    sansColonne: true,
    azimut: 72,
    ancre: VOLANT,
    continu: true,
    decor: [
      { type: 'banc', de: [0, 0.245, 0.7], a: [0, 0.245, -0.75], largeur: 0.09 },
      CHARIOT_DU_RAMEUR,
      { type: 'caisson', lieu: [0, 0.32, 1.44], taille: [0.3, 0.64, 0.24] },
      { type: 'plateau', incline: 0.785, fixe: true },
    ],
    cles: [
      {
        duree: 1.35,
        effort: 'passage',
        par: [
          { part: 0.2, pose: RETOUR_1 },
          { part: 0.45, pose: RETOUR_2 },
          { part: 0.75, pose: RETOUR_3 },
        ],
        pose: ATTAQUE,
      },
      {
        duree: 0.95,
        effort: 'explosif',
        par: [
          { part: 0.28, pose: POUSSEE_1 },
          { part: 0.55, pose: POUSSEE_2 },
          { part: 0.78, pose: POUSSEE_3 },
        ],
        pose: DEGAGE,
      },
    ],
  }),
  tirageDeSki: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0.14, 2.1, 0.72],
    continu: true,
    cles: repeter(tirerSurLesPoignees, SKIER),
  }),
  marche: () => ({ azimut: 66, continu: true, cles: enMarchant({ reste: balancerLesBras }) }),
  marcheInclinee: () => ({
    azimut: 66,
    continu: true,
    decor: [
      {
        type: 'banc',
        de: [0, 0.06 + 0.72 * PENTE, 0.72],
        a: [0, 0.06 - 0.72 * PENTE, -0.72],
        largeur: 0.58,
        dossier: true,
      },
    ],
    cles: enMarchant({
      hauteur: TAPIS_AU_CENTRE + CHEVILLE_AUX_ORTEILS * PENTE,
      sol: surTapis,
      reste: (cote, enDouble) => ({ ...balancerLesBras(cote, enDouble), penche: 7, tete: -4 }),
    }),
  }),
  marcheChargee: () => ({
    porte: 'mains',
    azimut: 56,
    continu: true,
    cles: enMarchant({ duree: 0.7, reste: () => ({ bras: CHARGES_LE_LONG_DU_CORPS }) }),
  }),
  marcheUnCote: () => ({
    porte: 'mains',
    azimut: 42,
    continu: true,
    cles: enMarchant({
      duree: 0.7,
      reste: () => ({ bras: CHARGES_LE_LONG_DU_CORPS, brasDroit: BRAS_LIBRE_ECARTE }),
    }),
  }),
  marcheHexagonale: () => ({
    porte: 'mains',
    azimut: 56,
    continu: true,
    cles: enMarchant({ duree: 0.7, reste: () => ({ bras: POIGNEES_HEXAGONALES }) }),
  }),
  marcheDeLOurs: () => ({ azimut: 58, continu: true, cles: marcherCommeUnOurs() }),
});
