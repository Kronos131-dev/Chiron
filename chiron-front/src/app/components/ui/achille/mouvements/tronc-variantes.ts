import { differer } from '../differe';
import { Cle, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  ABDOS,
  LARGEUR_DES_PIEDS,
  MAIN_A_LA_TEMPE,
  PARALLELES,
  PIEDS_CALES,
  brasLances,
  enAppui,
  enSeRelevantDuBanc,
  surLeFlanc,
  tendues,
} from './abdos';
import {
  Repetition,
  EN_DEGRES,
  jalonner,
  melanger,
  repeter,
  resoudre,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { assisA } from './bancs';
import { CHARNIERES, EN_DESCENDANT_D_ABORD } from './charnieres';
import { SOCLE_DU_LANDMINE } from './epaules';
import { haltereEntreLesPieds } from './isolations';
import { JAMBES_VARIANTES, moulin } from './jambes-variantes';
import {
  PAUMES_FACE_A_FACE,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  balancier,
  brasVers,
  epauleTournee,
  lEpaule,
  melangerLesAxes,
  paumeAuSol,
  pencherAvec,
  plierLeCoude,
} from './membres';
import {
  BRAS_CROISES,
  JAMBE_VERROUILLEE,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  enPlanche,
  mainsDerriereLaTete,
  surLeBuste,
  surLesOrteils,
} from './postures';
import { AUX_PIEDS, PIEDS_EN_L_AIR, genouxRamenes } from './sangles';
import { SE_HISSER, seHisser } from './tirage';
import {
  BARRE_DE_TRACTION,
  DOS_PLAQUE,
  MAINS_AUX_TEMPES,
  MAINS_LE_LONG_DU_CORPS,
  ROULER,
  TRONC,
  aGenoux,
  auSol,
  enroule,
  enroulerLaCorde,
  pendu,
} from './tronc';
import {
  avecLesBras,
  deplacer,
  enMiroir,
  parLaDescente,
  surChaquePose,
  unCotePuisLAutre,
} from './variantes';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const ENROULER: Repetition = { aller: 1.1, retour: 1.8, enHaut: 0.45, enBas: 0.2 };
const S_INCLINER: Repetition = { aller: 1.2, retour: 1.7, enHaut: 0.3, enBas: 0.2 };
const TOURNER: Repetition = { aller: 1, retour: 1.5, enHaut: 0.3, enBas: 0.2 };

const HAUTEUR_DU_BANC = 0.435;
const BANC_ALLONGE: Decor = { type: 'banc', de: [0, 0.4, 0.16], a: [0, 0.4, -0.98] };
const surLeBanc = (pose: Pose): Pose => deplacer(pose, HAUTEUR_DU_BANC);
const MAINS_AU_BANC: Bras = { main: [0.2, 0.44, 0.02], coude: [1, 0.2, -0.5], prise: [0, 0, 1] };

const brasVus = (bras: Triplet, avant: Triplet, paume: Triplet): Bras => ({
  bras,
  avant,
  paume,
  avecLeBuste: true,
});
const BRAS_DANS_LE_PROLONGEMENT = brasVus([-0.06, 1, 0.06], [-0.3, 1, 0], [-0.1, 1, 0]);

const enRadians = (degres: number) => degres / EN_DEGRES;

const tournerLeMembre = <Membre extends Bras | Jambe>(membre: Membre, degres: number): Membre => {
  const { avecLeBuste, main } = membre as Bras;
  const axes = avecLeBuste
    ? []
    : ['coude', 'bras', 'avant', 'prise', 'paume', 'cuisse', 'tibia', 'genou', 'pointe'];
  const tournes = Object.entries(membre)
    .filter(([axe]) => axes.includes(axe))
    .map(([axe, vecteur]) => [axe, pencherAvec(vecteur as Triplet, degres)]);
  return {
    ...membre,
    ...Object.fromEntries(tournes),
    ...(main && !avecLeBuste && { main: pencherAvec(main, degres) }),
  };
};

// WHY: sur un banc incliné, le geste est le même qu'au sol, couché sur une autre pente. On bascule
// donc la pose entière plutôt que d'en écrire une seconde qui finirait par diverger.
const surUnePente = (pose: Pose, degres: number, pied: Triplet): Pose => {
  const { bassin, penche = 0, bras, jambe } = pose;
  const incline = pencherAvec(bassin, degres);
  return {
    ...pose,
    bassin: incline.map((axe, rang) => axe + pied[rang]) as Triplet,
    penche: penche + degres,
    bras: tournerLeMembre(bras, degres),
    jambe: tournerLeMembre(jambe, degres),
  };
};
const PENTE_DU_CRUNCH_INVERSE = 24;
const PIED_DU_BANC_INCLINE: Triplet = [0, 0.43, 0.1];

const PENTE_DE_LA_CHAISE = 45;
const surLeBancDeCote: Chemin = (part) => {
  const [bas, cote] = [
    Math.cos(enRadians(PENTE_DE_LA_CHAISE)),
    Math.sin(enRadians(PENTE_DE_LA_CHAISE)),
  ];
  const jambe = (sens: 1 | -1, z: number): Jambe => ({
    cuisse: [sens * cote, -bas, z],
    tibia: [sens * cote, -bas, z],
    genou: [0, 0, 1],
    pointe: [sens * 0.1, -0.1, 1],
  });
  return {
    bassin: [0, 0.86, 0],
    roulis: PENTE_DE_LA_CHAISE,
    flanc: melanger(44, -6, part),
    tete: 0,
    bras: mainsDerriereLaTete([1, 0.1, 0.1]),
    jambe: jambe(1, 0.12),
    jambeDroite: jambe(-1, -0.12),
  };
};
const CHAISE_A_45: Decor[] = [
  { type: 'tige', de: [-0.12, 0.7, -0.2], a: [-0.12, 0.7, 0.2], rayon: 0.075, matiere: 'cuir' },
  { type: 'tige', de: [-0.12, 0.66, 0], a: [-0.12, 0, 0], rayon: 0.024 },
  { type: 'tige', de: [-0.12, 0.02, 0], a: [0.78, 0.02, 0], rayon: 0.024 },
  { type: 'caisson', lieu: [0.66, 0.15, 0], taille: [0.05, 0.3, 0.4] },
];

const surLaMachineAbdos: Chemin = (part) => {
  const penche = melanger(-12, 4, part);
  return {
    bassin: [0, assisA(HAUTEUR_DU_BANC, penche), 0],
    penche,
    dos: selon(part, -2, 22, 40),
    tete: melanger(2, 12, part),
    bras: { ...surLeBuste([0.2, 1.66, 0.2], [0.5, -0.2, 1]), pronation: 90 },
    jambe: {
      cuisse: [0.12, 0.02, 1],
      tibia: [0, -1, -0.22],
      pointe: [0, 0, 1],
    },
  };
};
const MACHINE_ABDOS: Decor[] = [
  { type: 'banc', de: [0, 0.4, 0.26], a: [0, 0.4, -0.2] },
  { type: 'banc', de: [0, 0.52, -0.2], a: [0, 0.98, -0.32], dossier: true },
  { type: 'boudin', membre: 'chevilles', devant: 0.09 },
  {
    type: 'tige',
    de: { os: 'thorax', ecart: [-0.32, 0.12, 0.27], tourne: true },
    a: { os: 'thorax', ecart: [0.32, 0.12, 0.27], tourne: true },
    rayon: 0.055,
    matiere: 'cuir',
  },
  ...[-0.2, 0.2].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'thorax', ecart: [x, 0.28, 0.18], tourne: true },
      a: { os: 'thorax', ecart: [x, 0.5, 0.23], tourne: true },
      rayon: 0.017,
    }),
  ),
];

const RAYON_DU_DISQUE = 0.225;
const BRAS_TENDUS = 0.586;

// WHY: bras tendus à l'aplomb des épaules, la barre roule vers les pieds et les hanches montent. Les
// orteils ne bougent pas : l'angle des jambes suffit à dire où sont le bassin, le dos et la barre.
const roulerEnCarpe: Chemin = (part) => {
  const angle = melanger(62, 33, part);
  const { cheville, jambe } = surLesOrteils(-0.86, 70);
  const appui: Appui = {
    bassin: [
      0,
      cheville.y + JAMBE_VERROUILLEE * Math.cos(enRadians(angle)),
      cheville.z + JAMBE_VERROUILLEE * Math.sin(enRadians(angle)),
    ],
    dos: 8 * part,
    tete: melanger(-14, 8, part),
    omoplates: -8,
    jambe,
  };
  const epaule = (penche: number) => lEpaule({ ...appui, penche }, 0);
  const penche = resoudre((degres) => epaule(degres)[1] - RAYON_DU_DISQUE - BRAS_TENDUS, 40, 130);
  return {
    ...appui,
    penche,
    bras: {
      main: [0.27, RAYON_DU_DISQUE, epaule(penche)[2]],
      coude: [1, 0.2, 0],
      prise: PRONATION,
    },
  };
};

const roulerDepuisLeBanc: Chemin = (part) => {
  const { bassin, jambe } = aGenoux(melanger(4, 50, part));
  const appui: Appui = {
    bassin: [0, bassin[1] + HAUTEUR_DU_BANC, bassin[2]],
    jambe,
    penche: selon(part, 95, 94, 95),
    dos: melanger(14, 4, part),
    tete: -10,
  };
  const epaule = lEpaule(appui, melanger(0, 0.8, part));
  const chute = epaule[1] - RAYON_DU_DISQUE;
  return {
    ...appui,
    bras: {
      main: [
        0.24,
        RAYON_DU_DISQUE,
        epaule[2] + Math.sqrt(Math.max(0, BRAS_TENDUS ** 2 - chute ** 2)),
      ],
      coude: [1, 0.2, 0],
      prise: PRONATION,
    },
  };
};

const AVANT_BRAS_AU_SOL: Triplet = [0.26, 0.045, 0.36];
const BRAS_SEUL = 0.254;

// WHY: à la scie, les avant-bras ne quittent pas le sol et le corps reste une planche. Il recule de
// toute la longueur que l'épaule gagne en tournant autour du coude, ni plus, ni moins.
const scier =
  (pieds: number): Chemin =>
  (part) => {
    const recul = enRadians(melanger(-8, 34, part));
    const [, coudeY, coudeZ] = AVANT_BRAS_AU_SOL;
    const epaule = {
      y: coudeY + BRAS_SEUL * Math.cos(recul),
      z: coudeZ - BRAS_SEUL * Math.sin(recul),
    };
    const planche = (hauteur: number, avance = 0) => ({
      ...enPlanche(hauteur, { pieds, avance }),
      omoplates: -6,
    });
    const epauleDe = (pose: Pose) => lEpaule(pose, -0.1);
    const hauteur = resoudre((essai) => epaule.y - epauleDe(planche(essai))[1], 0.05, 0.7);
    return {
      ...planche(hauteur, epaule.z - epauleDe(planche(hauteur))[2]),
      tete: -12,
      bras: {
        main: [0.19, 0.055, coudeZ + 0.3275],
        coude: [0.3, 0.1, -1],
        prise: POUCES_EN_HAUT,
      },
    };
  };
const SCIER: Repetition = {
  aller: 1.2,
  retour: 1.2,
  enHaut: 0.2,
  enBas: 0.15,
  effortAller: 'excentrique',
  effortRetour: 'concentrique',
};

const DEMI_BALLON = 0.3;
const surLeDemiBallon: Chemin = (part) => {
  const appui: Appui = {
    bassin: [0, 0.2, 0.08],
    penche: melanger(-72, -62, part),
    dos: melanger(-26, 26, part),
    tete: melanger(-4, 10, part),
    jambe: { pied: [0.3, 0, 0.56], ouverture: 20, genou: [0.5, 1, 0.3] },
  };
  const angle = melanger(-52, -44, part);
  const sens: Triplet = [-0.1, Math.cos(enRadians(angle)) * 0.62, 1];
  return {
    ...appui,
    bras: { ...plierLeCoude(appui, { bras: sens, flexion: 14 }), prise: PAUMES_FACE_A_FACE },
  };
};

const RAMENE: Jambe = {
  cuisse: [0.05, 1, -0.34],
  tibia: [0, -0.35, 1],
  pointe: [0, 0.5, 1],
};
const MAINS_QUI_POUSSENT: Bras = { ...MAINS_LE_LONG_DU_CORPS, main: [0.3, 0.045, -0.055] };
const FUSEE: Pose = auSol({
  bras: MAINS_QUI_POUSSENT,
  bassin: [0, 0.36, -0.12],
  penche: -122,
  dos: 24,
  tete: 22,
  jambe: { cuisse: [0.03, 1, 0.1], tibia: [0, 1, 0.02], pointe: [0, 1, 0.25] },
});
const ramenerPuisPousser = (): Cle[] => {
  const allonge = auSol({ jambe: tendues(3), bras: MAINS_QUI_POUSSENT });
  const groupe = auSol({
    bras: MAINS_QUI_POUSSENT,
    bassin: [0, 0.15, 0],
    penche: -100,
    dos: 16,
    jambe: RAMENE,
  });
  return [
    {
      duree: 2,
      pose: allonge,
      effort: 'excentrique',
      pause: 0.2,
      par: [{ part: 0.45, pose: groupe }],
    },
    { duree: 0.9, pose: groupe, effort: 'concentrique' },
    { duree: 0.8, pose: FUSEE, effort: 'explosif', pause: 0.35 },
  ];
};

const CORDE_AU_SOL: Triplet = [-1.05, 0.12, -0.15];

// WHY: la projection de judo : la charge est derrière l'épaule, et c'est le pivot des hanches qui
// l'emmène. Les bras ne tirent pas, ils restent collés au buste qui tourne et s'enroule.
const projeter: Chemin = (part) => ({
  bassin: [melanger(-0.1, 0.09, part), melanger(0.8, 0.83, part), 0],
  lacet: melanger(-34, 42, part),
  torsion: melanger(-26, 26, part),
  penche: selon(part, 26, 6, 24),
  dos: selon(part, 8, 4, 26),
  tete: selon(part, 0, 0, 8),
  bras: surLeBuste(
    [selon(part, 0.16, 0.0, 0.02), selon(part, 1.1, 1.38, 1.2), selon(part, 0.42, 0.26, 0.3)],
    [1, -0.3, 0],
    POUCES_EN_HAUT,
  ),
  brasDroit: surLeBuste(
    [selon(part, 0.1, 0.16, 0.08), selon(part, 1.06, 1.42, 1.26), selon(part, 0.44, 0.22, 0.26)],
    [1, -0.4, 0],
    POUCES_EN_HAUT,
  ),
  jambe: {
    pied: [0.32, 0, 0],
    ouverture: melanger(-12, 40, part),
    talon: melanger(20, 0, part),
    genou: [0.4, 0, 1],
  },
  jambeDroite: {
    pied: [0.32, 0, 0],
    ouverture: melanger(40, -24, part),
    talon: melanger(0, 22, part),
    genou: [0.4, 0, 1],
  },
});

const DOS_A_LA_POULIE: Triplet = [0.05, 2.15, -0.75];
const CORDE_AUX_EPAULES = surLeBuste([0.13, 1.47, 0.13], [0.7, -1, 0.35], POUCES_EN_HAUT);
const assisDosALaPoulie: Chemin = (part) => {
  const penche = melanger(-4, 14, part);
  return {
    bassin: [0, assisA(HAUTEUR_DU_BANC, penche), 0],
    penche,
    dos: selon(part, -8, 20, 44, 58),
    tete: selon(part, 0, 10, 16),
    bras: CORDE_AUX_EPAULES,
    jambe: { pied: [0.2, 0, 0.36], ouverture: 12, genou: [0.3, 1, 0.5] },
  };
};
const deboutDosALaPoulie: Chemin = (part) => ({
  ...surLesPieds({ ecart: 0.16, ouverture: 10, tibia: 6, cuisse: 16 }),
  penche: melanger(8, 24, part),
  dos: selon(part, -6, 20, 42, 56),
  tete: selon(part, 0, 10, 16),
  bras: CORDE_AUX_EPAULES,
});

const RAYON_DU_BALLON = 0.24;
const JAMBES_SUR_LE_BALLON: Jambe = {
  cuisse: [0.08, 1, 0.12],
  tibia: [-0.02, 0.0, 1],
  pointe: [-0.1, 0.8, 0.5],
};
const enroulerAuSol =
  (reste: Partial<Pose>, buste = -82, dos = 38): Chemin =>
  (part) =>
    auSol({ ...enroule(part, buste, dos), ...reste });

const enTenantDesHalteres = (geste: Geste): Geste =>
  surChaquePose(
    geste,
    (pose) => {
      const tenir = ({ paume: _, ...bras }: Bras): Bras => {
        const [, haut, devant] = bras.avant!;
        return { ...bras, prise: [0, -devant, haut] };
      };
      return {
        ...pose,
        bras: tenir(pose.bras),
        ...(pose.brasDroit && { brasDroit: tenir(pose.brasDroit) }),
      };
    },
    { porte: 'mains' },
  );

const MAIN_SUR_LA_CUISSE_OPPOSEE: Bras = {
  bras: [0.3, -0.75, 0.5],
  avant: [-0.45, -0.3, 1],
  paume: [-0.5, -0.4, 1],
  avecLeBuste: true,
};
const obliqueAuDecline: Chemin = (part) => ({
  ...enSeRelevantDuBanc(melanger(0.34, 1, part), melanger(-30, -18, part), melanger(30, 30, part)),
  torsion: 40 * part,
  bras: MAIN_SUR_LA_CUISSE_OPPOSEE,
  brasDroit: MAIN_A_LA_TEMPE,
});

const APPUI_DU_DRAPEAU = { y: 0.565, z: -0.5 };
const DES_EPAULES_AU_BASSIN = 0.5;
const drapeau: Chemin = (part) => {
  const angle = melanger(12, 74, part);
  const [haut, devant] = [Math.sin(enRadians(angle)), Math.cos(enRadians(angle))];
  const axe: Triplet = [0.03, haut, devant];
  return {
    bassin: [
      0,
      APPUI_DU_DRAPEAU.y + DES_EPAULES_AU_BASSIN * haut,
      APPUI_DU_DRAPEAU.z + DES_EPAULES_AU_BASSIN * devant,
    ],
    penche: -90 - angle,
    tete: Math.min(52, angle * 0.9),
    haussement: 10,
    bras: { main: [0.16, 0.42, -0.93], coude: [0.6, 1, -0.1], prise: [0, 0.4, 1] },
    jambe: { cuisse: axe, tibia: axe, genou: [0, devant, -haut], pointe: [0, haut + 0.2, devant] },
  };
};

const HALTERE_DERRIERE_LA_TETE = surLeBuste([0.05, 1.5, -0.16], [0.9, 1, 0.3], [-0.2, 0, -1]);

const seReleverJambesTendues: Chemin = (part) => {
  const appui = {
    ...auSol({ ...enroule(part, -8, selon(part, 0, 34, 30, 10)) }),
    bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.092, part), 0] as Triplet,
    jambe: tendues(1),
  };
  const tourne = pencherAvec([0, 0, 1], (appui.penche ?? 0) + (appui.dos ?? 0));
  return {
    ...appui,
    bras: {
      bras: [-0.24, 1, 0.02],
      avant: [-0.22, 1, 0.02],
      coude: [0.9, 0, -0.2],
      prise: [0, tourne[1] * 0.2, 1],
    },
  };
};

const crunchSurLeBallon: Chemin = (part) => ({
  bassin: [0, 0.62, 0.14],
  penche: melanger(-92, -84, part),
  dos: melanger(-34, 26, part),
  tete: melanger(-6, 10, part),
  bras: BRAS_CROISES,
  jambe: { pied: [0.19, 0, 0.46], ouverture: 10, genou: [0.2, 1, 0.4] },
});

const LONGUEUR_DU_FEMUR = 0.4137;
const LONGUEUR_DU_TIBIA = 0.4122;
const RAYON_DU_GROS_BALLON = 0.26;
const ramenerLeGrosBallon: Chemin = (part) => {
  const pose = genouxRamenes(part);
  const normer = (axe: Triplet) => axe.map((valeur) => valeur / Math.hypot(...axe)) as Triplet;
  const [cuisse, tibia] = [normer(pose.jambe.cuisse!), normer(pose.jambe.tibia!)];
  const long = LONGUEUR_DU_TIBIA * melanger(0.72, 0.94, part);
  const [, y, z] = pose.bassin.map(
    (axe, rang) => axe + LONGUEUR_DU_FEMUR * cuisse[rang] + long * tibia[rang],
  );
  return {
    ...pose,
    objet: [0, y - RAYON_DU_GROS_BALLON - 0.04, z],
    vol: 1,
  };
};

const PAPILLON: Jambe = {
  pied: [0.055, 0.02, 0.26],
  ouverture: 50,
  genou: [1, 0.75, 0.1],
};

const enCarpeALaBarre: Chemin = (part) =>
  pendu(
    {
      penche: selon(part, 2, -10, -34, -62),
      dos: selon(part, 0, 6, 18, 26),
      tete: 8,
      omoplates: 4,
      haussement: melanger(4, -4, Math.min(1, part * 3)),
      jambe: {
        cuisse: [0.04, selon(part, -1, -0.5, 0.4, 1), selon(part, 0.05, 0.85, 1, 0.42)],
        tibia: [0, selon(part, -1, -0.55, 0.36, 1), selon(part, 0, 0.8, 1, 0.36)],
        genou: [0, selon(part, 0, 0.8, 0.9, 0.4), selon(part, 1, 0.55, -0.4, -1)],
        pointe: [0, selon(part, -0.8, -0.2, 0.8, 1), selon(part, 1, 1, 1, 0.5)],
      },
    },
    melanger(0.03, 0.24, part),
  );

const pedalerSuspendu = (): Cle[] => {
  const tronc = { penche: -4, dos: 8, tete: 4, omoplates: 4, haussement: 0 };
  const haute: Jambe = { cuisse: [0.05, 0.1, 1], tibia: [0, -1, -0.1], genou: [0, 1, 1] };
  const passe: Jambe = { cuisse: [0.05, -0.75, 0.66], tibia: [0, -0.85, -0.5], genou: [0, 0.5, 1] };
  const basse: Jambe = { cuisse: [0.05, -1, 0.06], tibia: [0, -1, -0.03], genou: [0, 0, 1] };
  const pose = (jambe: Jambe, jambeDroite: Jambe) => pendu({ ...tronc, jambe, jambeDroite }, 0.06);
  return [
    { duree: 0.42, pose: pose(haute, basse), par: [{ part: 0.5, pose: pose(passe, passe) }] },
    { duree: 0.42, pose: pose(basse, haute), par: [{ part: 0.5, pose: pose(passe, passe) }] },
  ];
};

const POIGNEE_DU_HUIT = 0.3;
const KETTLEBELL_LIBRE: Decor[] = [
  { type: 'boule', lieu: { os: 'objet', ecart: [0, -0.15, 0] }, rayon: 0.095, matiere: 'fonte' },
  ...[-0.055, 0.055].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'objet', ecart: [x, 0, 0] },
      a: { os: 'objet', ecart: [x * 0.8, -0.09, 0] },
      rayon: 0.014,
      matiere: 'fonte',
    }),
  ),
  {
    type: 'tige',
    de: { os: 'objet', ecart: [-0.055, 0, 0] },
    a: { os: 'objet', ecart: [0.055, 0, 0] },
    rayon: 0.014,
    matiere: 'fonte',
  },
];

// WHY: la kettlebell dessine un huit autour des tibias. Chaque main la reçoit derrière sa jambe, la
// ramène devant par l'extérieur, puis la repasse entre les jambes. Le dos, lui, ne bouge pas.
const huitEntreLesJambes = (): Cle[] => {
  const appui: Appui = {
    ...surLesPieds({ tibia: 10, cuisse: 78, ecart: 0.36, ouverture: 24 }),
    penche: 62,
    dos: -4,
    tete: -20,
  };
  const libre: Bras = {
    main: [0.52, 0.46, 0.06],
    coude: [1, 0.3, -0.4],
    prise: PRONATION,
    vide: true,
  };
  const temps = (main: Triplet, torsion: number, autre: Bras = libre): Pose => ({
    ...appui,
    torsion,
    objet: main,
    vol: 1,
    bras: { main, coude: [1, 0.3, -0.4], prise: PRONATION },
    brasDroit: autre,
  });
  const moitie = [
    temps([0.12, POIGNEE_DU_HUIT + 0.02, -0.06], 8, { ...libre, main: [0.16, 0.5, 0.24] }),
    temps([0.56, 0.36, 0.0], 4),
    temps([0.36, 0.36, 0.34], -4),
    temps([0.02, 0.34, 0.2], -10, { ...libre, main: [0.4, 0.38, -0.1] }),
  ];
  return [...moitie, ...moitie.map(enMiroir)].map((pose) => ({ duree: 0.32, pose }));
};

// WHY: d'un côté à l'autre, la charge suit un arc. Trois poses de passage le couperaient par des cordes,
// et les bras tendus plieraient entre deux.
const HUITIEMES = [1, 2, 3, 4, 5, 6, 7];
const dUnCoteALAutre = (pose: (part: number) => Pose): Cle['par'] =>
  HUITIEMES.map((rang) => ({
    part: rang / 8,
    pose: pose(Math.sin(Math.PI * (rang / 8 - 0.5))),
  }));

const LONGUEUR_DE_LA_BARRE = 1.94;
const demiTourDuLandmine = (): Cle[] => {
  const pose = (cote: number): Pose => {
    const x = 0.44 * cote;
    const y = melanger(1.42, 0.92, Math.abs(cote) ** 1.4);
    const [, socleY, socleZ] = SOCLE_DU_LANDMINE;
    const z = socleZ - Math.sqrt(LONGUEUR_DE_LA_BARRE ** 2 - x ** 2 - (y - socleY) ** 2);
    const [gauche, droite] = [Math.max(0, cote), Math.max(0, -cote)];
    const mains = (sens: 1 | -1): Bras => ({
      main: [sens * x + 0.03, y, z],
      coude: [0.8, -0.8, 0],
      prise: POUCES_EN_HAUT,
    });
    const buste = (recul: number) => {
      const faceALaBarre = Math.atan2(x - 0.03 * cote, z + recul) * EN_DEGRES;
      return {
        bassin: [0.03 * cote, melanger(0.89, 0.83, Math.abs(cote)), -recul] as Triplet,
        lacet: 0.47 * faceALaBarre,
        torsion: 0.53 * faceALaBarre,
        penche: melanger(-2, 15, Math.abs(cote)),
        dos: -3,
      };
    };
    const portee = (recul: number) =>
      Math.max(
        ...([1, -1] as const).map((sens) => {
          const epaule = epauleTournee(buste(recul), sens);
          return Math.hypot(...mains(sens).main!.map((axe, rang) => axe - epaule[rang]));
        }),
      );
    return {
      ...buste(resoudre((recul) => BRAS_TENDUS - portee(recul), 0, 0.4)),
      tete: -3,
      bras: mains(1),
      brasDroit: mains(-1),
      jambe: {
        pied: [0.27, 0, -0.16],
        ouverture: melanger(14, 34, gauche) - 26 * droite,
        talon: 22 * droite,
        genou: [0.3, 0, 1],
      },
      jambeDroite: {
        pied: [0.27, 0, -0.16],
        ouverture: melanger(14, 34, droite) - 26 * gauche,
        talon: 22 * gauche,
        genou: [0.3, 0, 1],
      },
    };
  };
  return ([1, -1] as const).map((cote) => ({
    duree: 1.1,
    pose: pose(cote),
    effort: 'concentrique',
    pause: 0.1,
    par: dUnCoteALAutre((part) => pose(part * cote)),
  }));
};

const JAMBES_SUR_LE_BANC: Jambe = {
  cuisse: [0.06, 1, 0.1],
  tibia: [0, 0.0, 1],
  pointe: [0, 0.9, 0.4],
};
const obliqueAuSol: Chemin = (part) =>
  auSol({
    ...enroule(part, -78, 34),
    torsion: 36 * part,
    bras: MAINS_AUX_TEMPES,
    jambe: { ...JAMBES_SUR_LE_BANC, cuisse: [0.06, 1, melanger(0.1, -0.12, part)] },
    jambeDroite: JAMBES_SUR_LE_BANC,
  });

const BRAS_AU_SOL_DEVANT: Bras = {
  main: [0.6, 0.045, 0.48],
  coude: [0.4, 0.5, 0.4],
  paume: [0, -1, 0],
};
const surLeCote =
  (jambes: (part: number) => Pick<Pose, 'jambe' | 'jambeDroite'>, bassin = 0.15): Chemin =>
  (part) => ({
    bassin: [0, bassin, 0],
    roulis: 82,
    flanc: melanger(-17, -44, part),
    oreille: melanger(4, -4, part),
    bras: MAIN_A_LA_TEMPE,
    brasDroit: BRAS_AU_SOL_DEVANT,
    ...jambes(part),
  });
const jambesEmpilees = (pliees: boolean, leve: number): Pick<Pose, 'jambe' | 'jambeDroite'> => {
  const jambe = (sens: 1 | -1, haut: number): Jambe =>
    pliees
      ? { cuisse: [sens * 0.7, haut, 0.72], tibia: [sens, haut, -0.35], genou: [0, 0, 1] }
      : {
          cuisse: [sens, haut, 0.06],
          tibia: [sens, haut, 0.04],
          genou: [0, 0, 1],
          pointe: [sens * 0.5, haut, 1],
        };
  return { jambe: jambe(1, leve - 0.16), jambeDroite: jambe(-1, leve - 0.04) };
};

const COTE_DE_LA_POULIE_HAUTE: Triplet = [1.05, 2.1, 0];
const flechirSousLaPoulie: Chemin = (part) => ({
  ...LARGEUR_DES_PIEDS,
  bassin: [melanger(0, -0.05, part), LARGEUR_DES_PIEDS.bassin[1], LARGEUR_DES_PIEDS.bassin[2]],
  flanc: melanger(10, -34, part),
  bras: surLeBuste([0.33, 1.46, 0.08], [0.3, -1, 0], [0, 0, -1]),
  brasDroit: MAIN_SUR_LA_HANCHE,
});

const BALLE_EN_MAIN = 0.1;
const claquerDUneMain = (): Cle[] => {
  const pose = (part: number): Pose => {
    const appui: Appui = {
      bassin: [0, selon(part, 0.9, 0.86, 0.76, 0.66), selon(part, -0.02, 0, -0.06, -0.12)],
      penche: selon(part, -10, 8, 40, 58),
      dos: selon(part, -8, 6, 18, 22),
      torsion: selon(part, 16, 6, -8, -14),
      tete: selon(part, 4, -2, -8, -10),
      jambe: { pied: [0.13, 0, -0.32], talon: selon(part, 20, 34, 42, 46), genou: [0.1, 0, 1] },
      jambeDroite: { pied: [0.13, 0, 0.16], genou: [0.1, 0, 1] },
    };
    const angle = selon(part, 196, 140, 74, 26);
    const main = balancier(appui, 0.24, angle, 0.5);
    const paume: Triplet = [0, -Math.cos(enRadians(angle)), Math.sin(enRadians(angle))];
    return {
      ...appui,
      bras: { main, coude: [1, 0.3, -0.3], paume },
      brasDroit: {
        bras: [0.25, selon(part, -0.4, -0.7, -1), selon(part, 1, 0.5, -0.5)],
        avant: [0, selon(part, 0.1, 0, -0.5), selon(part, 1, 1, 0.7)],
        paume: [-0.2, 0, 1],
      },
      objet: main.map((axe, rang) => axe + (0.09 + BALLE_EN_MAIN) * paume[rang]) as Triplet,
      vol: 1,
    };
  };
  const fin = pose(1);
  const auSol: Triplet = [0.22, BALLE_EN_MAIN, fin.objet![2] + 0.05];
  return [
    {
      duree: 1.3,
      pose: pose(0),
      effort: 'passage',
      pause: 0.2,
      par: [
        { part: 0.4, pose: pose(1) },
        { part: 0.7, pose: { ...pose(0.6) } },
      ],
    },
    {
      duree: 0.45,
      pose: { ...fin, objet: auSol },
      effort: 'explosif',
      par: [
        { part: 0.35, pose: pose(0.34) },
        { part: 0.62, pose: pose(0.66) },
        { part: 0.82, pose: pose(0.94) },
      ],
      pause: 0.25,
    },
  ];
};

const releverEtPousser: Chemin = (part) => {
  const appui = {
    ...auSol(enroule(part, -4, selon(part, 0, 32, 26, 4))),
    bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.092, part), 0] as Triplet,
  };
  const pousse = Math.max(0, (part - 0.3) / 0.7);
  const poitrine = surLeThorax(appui, [0.08, 0.2]);
  const epaule = lEpaule(appui, melanger(-0.4, 1, pousse));
  const zenith: Triplet = [0.15, epaule[1] + 0.57, epaule[2] + 0.03];
  const main = melangerLesAxes([0.15, ...poitrine], zenith, pousse);
  return {
    ...appui,
    tete: (appui.tete ?? 0) - 10 * pousse,
    bras: {
      main,
      coude: melangerLesAxes([1, -0.7, 0], [1, 0, 0.1], pousse),
      pronation: 90,
    },
  };
};

const pousserLaBarreDesPieds: Chemin = (part) =>
  surLeBanc(
    auSol({
      bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.27, part), melanger(0, -0.03, part)],
      penche: melanger(-90, -118, part),
      dos: melanger(0, 32, part),
      tete: melanger(4, 12, part),
      bras: { main: [0.21, -0.03, -0.16], coude: [1, 0.2, -0.4], prise: [0, 0, 1] },
      jambe: {
        cuisse: [0.06, 1, melanger(0.12, 0.16, part)],
        tibia: [0, 1, melanger(-0.1, -0.12, part)],
        genou: [0, 0.2, -1],
        pointe: [0, 0.12, 1],
      },
    }),
  );
const BARRE_SOUS_LES_SEMELLES: Decor[] = [
  {
    type: 'tige',
    de: { os: 'chevilles', ecart: [-0.95, 0.115, 0.06] },
    a: { os: 'chevilles', ecart: [0.95, 0.115, 0.06] },
    rayon: 0.016,
  },
  ...[-0.72, 0.72].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'chevilles', ecart: [x - 0.03, 0.115, 0.06] },
      a: { os: 'chevilles', ecart: [x + 0.03, 0.115, 0.06] },
      rayon: 0.2,
      matiere: 'fonte',
    }),
  ),
];

const lancerUnSort = (): Cle[] => {
  const pose = (cote: number): Pose => {
    const loin = Math.abs(cote);
    const centre: Triplet = [0.38 * cote, melanger(1.16, 0.92, loin), melanger(0.5, 0.26, loin)];
    const buste = {
      bassin: [0.04 * cote, 0.83, -0.02] as Triplet,
      lacet: 26 * cote,
      torsion: 36 * cote,
      penche: 8,
      dos: -3,
    };
    const main = (sens: 1 | -1): Bras => ({
      main: brasVers(epauleTournee(buste, sens), [
        sens * centre[0] + 0.13,
        centre[1],
        centre[2] + 0.1 * sens * -cote,
      ]),
      coude: [0.7, -0.7, -0.3],
      prise: [-1, 0, 0.35 * sens * cote],
    });
    const pivot = (sens: number): Jambe => ({
      pied: [0.3, 0, 0],
      ouverture: 18 + 16 * sens * cote,
      talon: Math.max(0, -sens * cote) * 14,
      genou: [0.4, 0, 1],
    });
    return {
      ...buste,
      bras: main(1),
      brasDroit: main(-1),
      jambe: pivot(1),
      jambeDroite: pivot(-1),
    };
  };
  return ([1, -1] as const).map((cote) => ({
    duree: 1,
    pose: pose(cote),
    effort: 'concentrique',
    pause: 0.12,
    par: dUnCoteALAutre((part) => pose(part * cote)),
  }));
};

const teaser: Chemin = (part) =>
  auSol({
    ...enroule(part, -44, selon(part, 0, 26, 12)),
    bras: brasLances(melanger(178, 34, part)),
    jambe: tendues(melanger(3, 45, part)),
  });

const surLeBallonDeCote: Chemin = (part) => ({
  bassin: [0.16, 0.6, 0],
  roulis: 66,
  flanc: melanger(34, -14, part),
  bras: MAIN_A_LA_TEMPE,
  brasDroit: surLeBuste([-0.08, 1.12, 0.16], [1, -0.4, 0.3], [0, 1, 0]),
  jambe: { pied: [0.74, 0, -0.16], ouverture: 40, genou: [0.3, 0.2, 1] },
  jambeDroite: { pied: [-0.78, 0, 0.2], ouverture: -40, genou: [-0.2, 0.2, 1] },
});

const jambesTenduesAuxBarres: Chemin = (part) =>
  enAppui({
    penche: melanger(2, -12, part),
    dos: melanger(0, 14, part),
    tete: 4,
    jambe: {
      cuisse: [0.0, selon(part, -1, -0.7, 0), selon(part, 0.04, 0.72, 1)],
      tibia: [0, selon(part, -1, -0.68, 0.04), selon(part, 0.02, 0.74, 1)],
      genou: [0, selon(part, 0, 0.7, 1), selon(part, 1, 0.7, 0)],
      pointe: [0, selon(part, -0.3, 0.2, 0.9), selon(part, 1, 1, 0.4)],
    },
  });

const COLLIERS_AU_COU = {
  ...surLeBuste([0.14, 1.46, 0.15], [0.6, -1, 0.2]),
  pronation: 90,
};

const APPUI_DE_COPENHAGUE = 0.47;
const copenhague = (): Pose => {
  const pose = surLeFlanc({ pieds: APPUI_DE_COPENHAGUE - 0.27 });
  return {
    ...pose,
    jambe: { ...pose.jambe, cuisse: [1, -0.02, 0], tibia: [1, -0.02, 0] },
    jambeDroite: {
      cuisse: [-1, -0.12, 0.04],
      tibia: [-1, -0.12, 0.04],
      genou: [0, 0, 1],
      pointe: [0, 0, 1],
    },
  };
};

const BRAS_CHARGE: Bras = { bras: [0.02, 1, 0], avant: [0, 1, 0], prise: [-0.3, 0, -1] };
const TALON_POSE = { haut: 0.0889, long: 0.1419, sousLaCheville: 0.062 };
const allongeeSurLeTalon = (x: number, z: number, leve: number): Jambe => {
  const { haut, long, sousLaCheville } = TALON_POSE;
  const angle = enRadians(-leve);
  return {
    pied: [
      x,
      sousLaCheville - haut * Math.cos(angle) - long * Math.sin(angle),
      z - long - haut * Math.sin(angle) + long * Math.cos(angle),
    ],
    talon: -leve,
    genou: [0.1, 1, 0],
  };
};
const PIED_A_PLAT: Jambe = { pied: [0.17, 0, 0.44], ouverture: 6, genou: [0.15, 1, 0.3] };

// WHY: le relevé turc est une suite d'appuis, pas un mouvement continu : coude, main, hanche, genou,
// pied. Le bras chargé, lui, reste vertical d'un bout à l'autre ; tout le corps tourne dessous.
const COUCHE: Pose = {
  bassin: [0, 0.125, 0],
  penche: -88,
  tete: 6,
  bras: BRAS_CHARGE,
  brasDroit: { main: [0.62, 0.045, -0.32], coude: [0.4, 0, -1], ...paumeAuSol([1, 0.35]) },
  jambe: PIED_A_PLAT,
  jambeDroite: allongeeSurLeTalon(0.2, 0.8, 68),
};
const SUR_LE_COUDE: Pose = {
  ...COUCHE,
  penche: -56,
  roulis: 22,
  torsion: -16,
  dos: 12,
  tete: 2,
  regard: 14,
  brasDroit: { main: [0.62, 0.05, -0.12], coude: [0.2, -1, -0.8], ...paumeAuSol([0.7, 0.7]) },
};
const SUR_LA_MAIN: Pose = {
  ...COUCHE,
  penche: -32,
  roulis: 18,
  torsion: -12,
  dos: 4,
  tete: 0,
  regard: 14,
  brasDroit: { main: [0.5, 0.045, -0.24], coude: [0.7, 0.1, -0.7], ...paumeAuSol([0.8, -0.3]) },
};
const PONT_HAUT: Pose = {
  ...SUR_LA_MAIN,
  bassin: [0, 0.36, 0.02],
  penche: -32,
  roulis: 36,
  torsion: -4,
  dos: 0,
  jambeDroite: allongeeSurLeTalon(0.2, 0.79, 50),
};
const JAMBE_QUI_PASSE_DESSOUS: Pose = {
  ...SUR_LA_MAIN,
  bassin: [0.05, 0.47, -0.1],
  penche: -6,
  roulis: 54,
  torsion: 0,
  dos: 0,
  regard: 24,
  jambeDroite: { pied: [0.2, 0.05, -0.12], talon: 40, ouverture: 30, genou: [0.6, 0, 1] },
};
const TROIS_APPUIS: Pose = {
  ...JAMBE_QUI_PASSE_DESSOUS,
  bassin: [0.04, 0.5, -0.12],
  penche: 4,
  jambeDroite: { pied: [0.12, 0, -0.68], talon: 74, ouverture: 6, genou: [0.15, -0.6, 1] },
};
const LE_LONG_DU_CORPS: Bras = {
  main: [0.36, 0.6, 0.04],
  coude: [0.6, 0, -1],
  paume: [0, -1, 0.2],
};
const CHEVALIER: Pose = {
  bassin: [0, 0.49, -0.02],
  penche: 2,
  tete: -6,
  bras: BRAS_CHARGE,
  brasDroit: LE_LONG_DU_CORPS,
  jambe: PIED_A_PLAT,
  jambeDroite: { pied: [0.1, 0, -0.6], talon: 74, genou: [0.1, -0.6, 1] },
};
const EN_SE_LEVANT: Pose = {
  ...CHEVALIER,
  bassin: [0, 0.72, 0.16],
  penche: 12,
  brasDroit: { ...LE_LONG_DU_CORPS, main: [0.36, 0.84, 0.2] },
  jambeDroite: { pied: [0.1, 0, -0.4], talon: 60, genou: [0.1, -0.2, 1] },
};
const PIED_QUI_REVIENT: Pose = {
  ...CHEVALIER,
  bassin: [0.03, 0.89, 0.38],
  penche: 3,
  brasDroit: { ...LE_LONG_DU_CORPS, main: [0.38, 0.86, 0.4] },
  jambeDroite: { pied: [0.12, 0.08, 0.1], talon: 30, genou: [0.1, 0, 1] },
};
const DEBOUT_CHARGE: Pose = {
  ...CHEVALIER,
  bassin: [0, 0.912, 0.42],
  penche: 0,
  tete: -4,
  brasDroit: { ...LE_LONG_DU_CORPS, main: [0.38, 0.88, 0.42] },
  jambeDroite: { pied: [0.15, 0, 0.44], ouverture: 6, genou: [0.15, 0, 1] },
};
const ACCROUPI_SOUS_LA_CHARGE: Pose = {
  ...CHEVALIER,
  bassin: [0, 0.4, 0.2],
  penche: 24,
  tete: -14,
  brasDroit: { main: [0.42, 0.42, 0.36], coude: [0.8, 0, -1], paume: [0.2, -0.6, 1] },
  jambeDroite: { ...PIED_A_PLAT, genou: [0.4, 0.6, 1] },
  jambe: { ...PIED_A_PLAT, genou: [0.4, 0.6, 1] },
};
const ASSIS_AVANT_DE_POUSSER: Pose = {
  ...SUR_LA_MAIN,
  bassin: [0, 0.24, 0.05],
  penche: -10,
  roulis: 24,
  jambeDroite: { ...PIED_A_PLAT, pied: [0.19, 0.03, 0.42], genou: [0.5, 1, 0.4] },
};

const enPassantPar = (...poses: Pose[]) =>
  poses.map((pose, rang) => ({ part: (rang + 1) / (poses.length + 1), pose }));

const seRelever = (monter: Cle[], retour: Pose[]): Cle[] => [
  {
    duree: 1.05 * (retour.length + 1),
    pose: COUCHE,
    effort: 'excentrique',
    pause: 0.4,
    par: enPassantPar(...retour),
  },
  ...monter,
];
const releveTurc = (): Cle[] =>
  seRelever(
    [
      { duree: 1, pose: SUR_LE_COUDE, effort: 'concentrique' },
      { duree: 0.9, pose: SUR_LA_MAIN, effort: 'concentrique', suite: true, pause: 0.15 },
      { duree: 0.9, pose: PONT_HAUT, effort: 'concentrique', pause: 0.15 },
      {
        duree: 1.3,
        pose: TROIS_APPUIS,
        effort: 'passage',
        pause: 0.15,
        suite: true,
        par: [{ part: 0.5, pose: JAMBE_QUI_PASSE_DESSOUS }],
      },
      { duree: 1, pose: CHEVALIER, effort: 'concentrique', pause: 0.2 },
      {
        duree: 1.6,
        pose: DEBOUT_CHARGE,
        effort: 'concentrique',
        pause: 0.5,
        par: [
          { part: 0.45, pose: EN_SE_LEVANT },
          { part: 0.75, pose: PIED_QUI_REVIENT },
        ],
      },
    ],
    [
      PIED_QUI_REVIENT,
      EN_SE_LEVANT,
      CHEVALIER,
      TROIS_APPUIS,
      JAMBE_QUI_PASSE_DESSOUS,
      PONT_HAUT,
      SUR_LA_MAIN,
      SUR_LE_COUDE,
    ],
  );
const releveTurcAccroupi = (): Cle[] =>
  seRelever(
    [
      { duree: 1, pose: SUR_LE_COUDE, effort: 'concentrique' },
      { duree: 0.9, pose: SUR_LA_MAIN, effort: 'concentrique', suite: true, pause: 0.15 },
      {
        duree: 1.4,
        pose: ACCROUPI_SOUS_LA_CHARGE,
        effort: 'concentrique',
        pause: 0.2,
        par: [{ part: 0.5, pose: ASSIS_AVANT_DE_POUSSER }],
      },
      { duree: 1.3, pose: DEBOUT_CHARGE, effort: 'concentrique', pause: 0.5 },
    ],
    [ACCROUPI_SOUS_LA_CHARGE, ASSIS_AVANT_DE_POUSSER, SUR_LA_MAIN, SUR_LE_COUDE],
  );

const DEMI_CYLINDRE = 0.08;
const enEquilibreSurLaPlanche: Chemin = (part) => {
  const bascule = 7 * Math.sin(2 * Math.PI * part);
  const haut = 2 * DEMI_CYLINDRE + 0.012;
  return {
    bassin: [0, 0.85 + haut, -0.02 - 0.0012 * bascule],
    penche: 6 - 0.5 * bascule,
    dos: -2,
    tete: -4,
    objet: [0, haut - 0.012, 0],
    vol: 1,
    bascule,
    bras: {
      bras: [0.9, -0.55 + 0.02 * bascule, 0.25],
      avant: [0.8, -0.3, 0.55],
      paume: [0.8, -0.2, 0.7],
    },
    jambe: { pied: [0.2, haut, -0.04], ouverture: 10, talon: bascule, genou: [0.3, 0, 1] },
  };
};
const PLANCHE_D_EQUILIBRE: Decor[] = [
  {
    type: 'tige',
    de: [-0.3, DEMI_CYLINDRE, 0],
    a: [0.3, DEMI_CYLINDRE, 0],
    rayon: DEMI_CYLINDRE,
    matiere: 'caoutchouc',
  },
  {
    type: 'caisson',
    lieu: { os: 'objet', ecart: [0, 0, 0], tourne: true },
    taille: [0.7, 0.024, 0.4],
    matiere: 'bois',
  },
];

const auMoulin =
  (brasLibre: (part: number) => Bras): Chemin =>
  (part) => ({ ...moulin(part), brasDroit: brasLibre(part) });
const MAIN_DANS_LE_DOS = surLeBuste([0.04, 1.08, -0.2], [1, -0.2, -0.5], undefined);
const DANS_LE_DOS: Bras = { ...MAIN_DANS_LE_DOS, paume: [-1, 0.2, 0] };

const AU_RATELIER: Bras = {
  bras: [0.2, -1, 0.1],
  avant: [-0.1, 1, 0.5],
  prise: [-0.2, 0, -1],
};
const developperEnSInclinant = (): Cle[] => {
  const debout = moulin(0);
  const penche = moulin(1);
  const milieu = moulin(0.55);
  const AVANT_BRAS_VERTICAL: Bras = {
    bras: [0.86, -0.12, -0.5],
    avant: [0.02, 1, 0],
    pronation: 90,
  };
  const depart: Pose = { ...debout, bras: AU_RATELIER };
  return [
    {
      duree: 1.1,
      pose: depart,
      effort: 'excentrique',
      pause: 0.2,
    },
    {
      duree: 2,
      pose: penche,
      effort: 'concentrique',
      pause: 0.35,
      par: [{ part: 0.55, pose: { ...milieu, bras: AVANT_BRAS_VERTICAL } }],
    },
    {
      duree: 1.6,
      pose: debout,
      effort: 'concentrique',
      pause: 0.3,
      par: jalonner((part) => moulin(1 - part), 3),
    },
  ];
};

const BALLON_DU_DOS = 0.3;
const tournerSurLeBallon: Chemin = (part) => ({
  bassin: [0, 0.53, 0],
  penche: -89,
  roule: 42 * -part,
  torsion: 30 * -part,
  tete: 4,
  bras: {
    ...brasVus([-0.24, 0.02, 1], [-0.22, 0.02, 1], [0, 1, 0]),
    paume: undefined,
    prise: [0, 1, 0],
  },
  jambe: { pied: [0.2, 0, 0.44], ouverture: 6, genou: [0.2, 1, 0.3] },
});

const enroulerEnTournant: Chemin = (part) => {
  const pose = enroulerLaCorde(part);
  return { ...pose, torsion: 34 * Math.max(0, (part - 0.35) / 0.65) };
};

const ANCRE_A_HAUTEUR_D_EPAULE: Triplet = [1.25, 1.28, 0.2];
const pallofPuisRotation = (): Cle[] => {
  const pose = (tendu: number, tourne: number): Pose => ({
    ...surLesPieds({ ecart: 0.2, ouverture: 10, tibia: 8, cuisse: 11 }),
    torsion: -46 * tourne,
    lacet: -10 * tourne,
    bras: surLeBuste(
      [0.05, melanger(1.24, 1.36, tendu), melanger(0.19, 0.54, tendu)],
      [1, -0.7, 0],
      POUCES_EN_HAUT,
    ),
  });
  return [
    { duree: 0.9, pose: pose(0, 0), effort: 'excentrique', pause: 0.2 },
    { duree: 0.9, pose: pose(1, 0), effort: 'concentrique', pause: 0.2 },
    { duree: 1, pose: pose(1, 1), effort: 'concentrique', pause: 0.3 },
    { duree: 1.2, pose: pose(1, 0), effort: 'excentrique', suite: true, pause: 0.1 },
  ];
};

const GENOUX_SERRES: Decor[] = [
  { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.2] },
  { type: 'boudin', membre: 'genoux', devant: 0.11 },
  { type: 'tige', de: [-0.32, 1.18, 0.42], a: [0.32, 1.18, 0.42], rayon: 0.017 },
  { type: 'tige', de: [0, 1.18, 0.42], a: [0, 1.18, 0.78], rayon: 0.024 },
  { type: 'tige', de: [0, 1.18, 0.78], a: [0, 0, 0.78], rayon: 0.03, matiere: 'fonte' },
];
const pivoterLesHanches: Chemin = (part) => {
  const tourne = melanger(-34, 34, part);
  return {
    bassin: [0, assisA(HAUTEUR_DU_BANC), 0],
    lacet: tourne,
    torsion: -tourne,
    tete: 2,
    bras: { main: [0.24, 1.18, 0.42], coude: [0.8, -0.7, 0], prise: PRONATION },
    jambe: {
      cuisse: [0.14, 0.02, 1],
      tibia: [0, -1, 0.08],
      genou: [0, 0.4, 1],
      pointe: [0, 0, 1],
      avecLeBassin: true,
    },
  };
};

const ANCRE_BASSE: Triplet = [1.15, 0.12, 0.12];

// WHY: le bûcheron à l'envers. Les jambes poussent d'abord, les hanches tournent ensuite et le pied
// arrière pivote ; les bras tendus ne font que prolonger la diagonale jusqu'au-dessus de l'épaule.
const leverEnDiagonale: Chemin = (part) => {
  const tourne = selon(part, 44, 10, -34);
  return {
    bassin: [
      melanger(0.06, -0.05, part),
      selon(part, 0.6, 0.78, 0.875),
      selon(part, -0.16, -0.06, 0),
    ],
    lacet: tourne * 0.45,
    torsion: tourne * 0.55,
    penche: selon(part, 36, 12, -4),
    dos: -3,
    tete: selon(part, -14, -6, -4),
    bras: surLeBuste(
      [0.05, selon(part, 1.08, 1.34, 1.78), selon(part, 0.46, 0.55, 0.36)],
      [1, -0.4, 0],
      POUCES_EN_HAUT,
    ),
    jambe: {
      pied: [0.26, 0, 0],
      ouverture: melanger(30, -20, part),
      talon: selon(part, 0, 4, 26),
      genou: [0.4, 0, 1],
    },
    jambeDroite: {
      pied: [0.26, 0, 0],
      ouverture: melanger(6, 34, part),
      talon: selon(part, 10, 2, 0),
      genou: [0.4, 0, 1],
    },
  };
};

const ANCRE_DES_SANGLES: Triplet = [1.35, 2.35, 0.3];
const PIEDS_SERRES: Jambe = { pied: [0.12, 0, 0], ouverture: 6, genou: [0.1, 0, 1] };
const resisterALaRotation: Chemin = (part) => {
  const incline = melanger(17, 11, part);
  const axe: Triplet = [Math.sin(enRadians(incline)), -Math.cos(enRadians(incline)), 0];
  return {
    bassin: [-0.86 * axe[0], -0.89 * axe[1], 0],
    roulis: incline,
    torsion: melanger(44, -4, part),
    bras: surLeBuste([0.05, 1.36, 0.52], [1, -0.6, 0], POUCES_EN_HAUT),
    jambe: PIEDS_SERRES,
    jambeDroite: PIEDS_SERRES,
  };
};

export const TRONC_VARIANTES = differer({
  flexionObliqueAuBanc: () => ({
    azimut: 8,
    decor: CHAISE_A_45,
    cles: repeter(surLeBancDeCote, S_INCLINER),
  }),
  crunchMachine: () => ({
    azimut: 58,
    decor: MACHINE_ABDOS,
    cles: repeter(surLaMachineAbdos, ENROULER),
  }),
  rouleauEnCarpe: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(roulerEnCarpe, { ...ENROULER, aller: 1.4 }),
  }),
  rouleauDepuisLeBanc: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [{ type: 'banc', de: [0, 0.4, 0.12], a: [0, 0.4, -0.78] }],
    cles: repeter(roulerDepuisLeBanc, ROULER),
  }),
  scieAuSol: () => ({ azimut: 62, cles: repeter(scier(0), SCIER) }),
  scieSuspendue: () => ({ ...AUX_PIEDS, cles: repeter(scier(PIEDS_EN_L_AIR.pieds), SCIER) }),
  crunchPoulieDemiBallon: () => ({
    porte: 'jointes',
    azimut: 64,
    ancre: [0.12, 0.14, -1.75],
    decor: [{ type: 'boule', lieu: [0, -0.06, -0.2], rayon: DEMI_BALLON }],
    cles: repeter(surLeDemiBallon, ENROULER),
  }),
  fuseeAuSol: () => ({ azimut: 66, cles: ramenerPuisPousser() }),
  projectionDeJudo: () => ({
    porte: 'jointes',
    azimut: 30,
    ancre: CORDE_AU_SOL,
    ancreUnique: true,
    cles: repeter(projeter, TOURNER),
  }),
  crunchInversePoulie: () => ({
    ...surChaquePose(TRONC.crunchInverse, (pose) => ({ ...pose, bras: MAINS_AUX_TEMPES })),
    porte: 'chevilles',
    ancre: [0.05, 0.3, 1.75],
    sansColonne: false,
  }),
  crunchAssisPoulie: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: DOS_A_LA_POULIE,
    decor: [TABOURET],
    cles: repeter(assisDosALaPoulie, ENROULER),
  }),
  crunchDeboutPoulie: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: DOS_A_LA_POULIE,
    cles: repeter(deboutDosALaPoulie, ENROULER),
  }),
  crunchBrasTendus: () => ({
    azimut: 62,
    cles: repeter(enroulerAuSol({ bras: BRAS_DANS_LE_PROLONGEMENT }), ENROULER),
  }),
  crunchJambesSurBallon: () => ({
    azimut: 62,
    decor: [{ type: 'boule', lieu: [0, RAYON_DU_BALLON, 0.34], rayon: RAYON_DU_BALLON }],
    cles: repeter(enroulerAuSol({ bras: MAINS_AUX_TEMPES, jambe: JAMBES_SUR_LE_BALLON }), ENROULER),
  }),
  scarabeeLeste: () => enTenantDesHalteres(TRONC.scarabee),
  crunchObliqueDecline: () => ({
    azimut: 50,
    decor: PIEDS_CALES,
    cles: repeter(obliqueAuDecline, ENROULER),
  }),
  crunchInverseDecline: () => ({
    ...surChaquePose(TRONC.crunchInverse, (pose) =>
      surUnePente(
        { ...pose, bras: surLeBuste([0.14, 1.72, -0.12], [0.6, 0.6, 1], [0, 0, 1]) },
        PENTE_DU_CRUNCH_INVERSE,
        PIED_DU_BANC_INCLINE,
      ),
    ),
    decor: [{ type: 'banc', de: [0, 0.36, 0.2], a: [0, 0.84, -0.88] }],
  }),
  drapeauDuDragon: () => ({
    azimut: 72,
    decor: [BANC_ALLONGE],
    cles: parLaDescente({
      cles: repeter(drapeau, {
        aller: 1.4,
        retour: 3,
        enHaut: 0.3,
        enBas: 0.25,
        effortAller: 'concentrique',
        effortRetour: 'excentrique',
      }),
    }).cles,
  }),
  crunchDeclineLeste: () => ({
    ...avecLesBras(ABDOS.crunchDecline, HALTERE_DERRIERE_LA_TETE),
    porte: 'jointes',
  }),
  plancheLateraleHaltere: () => ({
    porte: 'mains',
    azimut: 25,
    cles: [
      {
        duree: 1,
        pose: {
          ...surLeFlanc({ mainAuSol: true }),
          bras: { bras: [0.06, 1, 0.02], avant: [0, 1, 0], prise: [0, 0, 1] },
        },
      },
    ],
  }),
  releveHaltereTendu: () => ({
    porte: 'jointes',
    azimut: 62,
    cles: repeter(seReleverJambesTendues, { ...ENROULER, aller: 1.5, retour: 2.3, paliers: 7 }),
  }),
  crunchSurBallon: () => ({
    azimut: 64,
    decor: [{ type: 'boule', lieu: [0, DEMI_BALLON - 0.02, -0.04], rayon: DEMI_BALLON }],
    cles: repeter(crunchSurLeBallon, ENROULER),
  }),
  genouxSurBallon: () => ({
    azimut: 66,
    decor: [{ type: 'boule', lieu: { os: 'objet' }, rayon: RAYON_DU_GROS_BALLON }],
    cles: repeter(ramenerLeGrosBallon, ENROULER),
  }),
  genouxAllongeAuBanc: () => ({
    azimut: 64,
    decor: [BANC_ALLONGE],
    cles: repeter(
      (part) =>
        surLeBanc(
          auSol({
            penche: melanger(-88, -98, part),
            dos: melanger(0, 14, part),
            bras: { ...MAINS_AU_BANC, main: [0.2, 0.005, 0.02] },
            jambe: {
              cuisse: melangerLesAxes([0.04, 0.02, 1], [0.05, 1, -0.02], part),
              tibia: melangerLesAxes([0, 0.02, 1], [0, 0.0, 1], part).map((axe, rang) =>
                rang === 1 ? axe - 0.5 * Math.sin(Math.PI * part) : axe,
              ) as Triplet,
            },
          }),
        ),
      ENROULER,
    ),
  }),
  crunchGrenouille: () => ({
    azimut: 74,
    cles: repeter(enroulerAuSol({ bras: BRAS_CROISES, jambe: PAPILLON }), ENROULER),
  }),
  tractionGroupee: () => ({
    azimut: 62,
    decor: BARRE_DE_TRACTION,
    cles: repeter(
      seHisser({
        ecart: 0.3,
        prise: SUPINATION,
        buste: -34,
        corps: (part) => ({
          dos: melanger(0, 22, part),
          jambe: {
            cuisse: [0.06, selon(part, -1, -0.3, 0.62), selon(part, 0.08, 0.9, 0.9)],
            tibia: [0, selon(part, -0.05, -0.6, -0.8), selon(part, -1, -0.5, 0.35)],
            genou: [0, 0.3, 1],
          },
        }),
      }),
      SE_HISSER,
    ),
  }),
  carpeALaBarre: () => ({
    azimut: 66,
    decor: BARRE_DE_TRACTION,
    cles: repeter(enCarpeALaBarre, { ...ENROULER, aller: 1.4, retour: 2.1 }),
  }),
  releveJanda: () => ({
    ...avecLesBras(TRONC.releveDeBuste, BRAS_CROISES),
    cles: repeter(
      (part) => {
        const pose = auSol({ ...enroule(part, -14, selon(part, 0, 34, 34, 22)) });
        return {
          ...pose,
          bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.092, part), 0],
          bras: BRAS_CROISES,
        };
      },
      { aller: 3.4, retour: 2.4, enHaut: 0.3, enBas: 0.25, paliers: 7 },
    ),
  }),
  huitKettlebell: () => ({
    azimut: 28,
    continu: true,
    decor: KETTLEBELL_LIBRE,
    cles: huitEntreLesJambes(),
  }),
  landmineDemiTour: () => ({
    porte: 'jointes',
    azimut: 28,
    ancre: SOCLE_DU_LANDMINE,
    cles: demiTourDuLandmine(),
  }),
  crunchObliquePiedsHauts: () =>
    unCotePuisLAutre({
      azimut: 50,
      decor: [{ type: 'banc', de: [-0.3, 0.4, 0.5], a: [0.3, 0.4, 0.5] }],
      cles: repeter(obliqueAuSol, ENROULER),
    }),
  crunchObliqueSurLeCote: () => ({
    azimut: 20,
    cles: repeter(
      surLeCote(() => jambesEmpilees(true, 0)),
      ENROULER,
    ),
  }),
  couteauLateral: () => ({
    azimut: 16,
    cles: repeter(
      surLeCote((part) => jambesEmpilees(false, melanger(0, 0.5, part))),
      ENROULER,
    ),
  }),
  flexionPoulieHauteUnBras: () => ({
    porte: 'mains',
    azimut: 14,
    ancre: COTE_DE_LA_POULIE_HAUTE,
    ancreUnique: true,
    cles: repeter(flechirSousLaPoulie, S_INCLINER),
  }),
  lancerAuSolUnBras: () => ({
    azimut: 58,
    decor: [{ type: 'boule', lieu: { os: 'objet' }, rayon: BALLE_EN_MAIN, matiere: 'cuir' }],
    cles: claquerDUneMain(),
  }),
  releveEtPresse: () => ({
    porte: 'jointes',
    azimut: 62,
    decor: [{ type: 'boudin', membre: 'chevilles', devant: 0.09 }],
    cles: repeter(releverEtPousser, { ...ENROULER, aller: 1.6, retour: 2.2, paliers: 7 }),
  }),
  releveDeBassinGuide: () => ({
    azimut: 60,
    decor: [BANC_ALLONGE, ...BARRE_SOUS_LES_SEMELLES],
    cles: repeter(pousserLaBarreDesPieds, ENROULER),
  }),
  balayageHalteres: () => ({ porte: 'mains', azimut: 26, cles: lancerUnSort() }),
  plancheLateraleSuspendue: () => ({
    porte: 'chevilles',
    azimut: 22,
    ancre: [0.72, 2.3, 0],
    ancreUnique: true,
    cles: [{ duree: 1, pose: surLeFlanc({ pieds: PIEDS_EN_L_AIR.pieds }) }],
  }),
  teaser: () => ({
    azimut: 62,
    cles: repeter(teaser, { aller: 1.5, retour: 2.4, enHaut: 1, enBas: 0.3, paliers: 7 }),
  }),
  flexionLateraleBallon: () => ({
    azimut: 10,
    decor: [
      { type: 'boule', lieu: [-0.13, DEMI_BALLON, 0], rayon: DEMI_BALLON },
      {
        type: 'tige',
        de: { os: 'tete', ecart: [0.12, 0.05, 0.01], tourne: true },
        a: { os: 'tete', ecart: [0.145, 0.05, 0.01], tourne: true },
        rayon: 0.11,
        matiere: 'fonte',
      },
    ],
    cles: repeter(surLeBallonDeCote, S_INCLINER),
  }),
  crunchLeste: () => ({
    porte: 'jointes',
    azimut: 62,
    cles: repeter(
      (part) => ({
        ...enroulerAuSol({})(part),
        bras: { ...surLeBuste([0.12, 1.32, 0.24], [1, -0.7, 0.2]), pronation: 90 },
      }),
      ENROULER,
    ),
  }),
  jambesTenduesAuxBarresLestees: () => ({
    azimut: 60,
    decor: [...PARALLELES, ...haltereEntreLesPieds()],
    cles: repeter(jambesTenduesAuxBarres, { ...ENROULER, retour: 2 }),
  }),
  releveDeclineElastique: () => ({
    ...avecLesBras(ABDOS.releveDecline, COLLIERS_AU_COU),
    porte: 'jointes',
    ancre: [0.2, 0.08, -1.05],
  }),
  genouxAlternesSuspendus: () => ({
    azimut: 60,
    continu: true,
    decor: BARRE_DE_TRACTION,
    cles: pedalerSuspendu(),
  }),
  plancheDeCopenhague: () => ({
    azimut: 22,
    decor: [
      {
        type: 'banc',
        de: [0.72, APPUI_DE_COPENHAGUE, -0.42],
        a: [0.72, APPUI_DE_COPENHAGUE, 0.42],
      },
    ],
    cles: [{ duree: 1, pose: copenhague() }],
  }),
  releveTurc: () => ({ porte: 'mains', azimut: 34, cles: releveTurc() }),
  releveTurcAccroupi: () => ({ porte: 'mains', azimut: 34, cles: releveTurcAccroupi() }),
  supermanLeste: () => ({
    ...surChaquePose(CHARNIERES.superman, (pose) => ({
      ...pose,
      bras: { ...pose.bras, paume: undefined, prise: PRONATION },
    })),
    porte: 'mains',
  }),
  plancheDEquilibre: () => ({
    azimut: 64,
    continu: true,
    decor: PLANCHE_D_EQUILIBRE,
    cles: [0, 0.25, 0.5, 0.75].map((part) => ({ duree: 0.8, pose: enEquilibreSurLaPlanche(part) })),
  }),
  moulinMainDansLeDos: () => ({
    ...JAMBES_VARIANTES.moulin,
    cles: repeter(
      auMoulin(() => DANS_LE_DOS),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  moulinDeuxKettlebells: () => ({
    ...JAMBES_VARIANTES.moulin,
    cles: repeter(
      auMoulin((part) => {
        const { paume: _, ...bras } = moulin(part).brasDroit!;
        return { ...bras, prise: [0, 0, 1] };
      }),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  developpeEnSInclinant: () => ({ porte: 'mains', azimut: -14, cles: developperEnSInclinant() }),
  rotationRussePoulie: () => ({
    porte: 'jointes',
    azimut: 40,
    ancre: [1.35, 1.12, -0.42],
    ancreUnique: true,
    decor: [{ type: 'boule', lieu: [0, BALLON_DU_DOS - 0.01, -0.42], rayon: BALLON_DU_DOS }],
    cles: repeter(tournerSurLeBallon, TOURNER),
  }),
  crunchPoulieEnTournant: () =>
    unCotePuisLAutre({
      ...TRONC.crunchPoulie,
      cles: repeter(enroulerEnTournant, ENROULER),
    }),
  pallofEtRotation: () => ({
    porte: 'jointes',
    azimut: 40,
    ancre: ANCRE_A_HAUTEUR_D_EPAULE,
    ancreUnique: true,
    cles: pallofPuisRotation(),
  }),
  rotationMachine: () => ({
    azimut: 34,
    decor: GENOUX_SERRES,
    cles: repeter(pivoterLesHanches, TOURNER),
  }),
  leverEnDiagonale: () => ({
    porte: 'jointes',
    azimut: 26,
    ancre: ANCRE_BASSE,
    ancreUnique: true,
    cles: repeter(leverEnDiagonale, { ...TOURNER, aller: 1.1 }),
  }),
  rotationSuspendue: () => ({
    porte: 'jointes',
    azimut: 34,
    ancre: ANCRE_DES_SANGLES,
    ancreUnique: true,
    cles: repeter(resisterALaRotation, TOURNER),
  }),
});
