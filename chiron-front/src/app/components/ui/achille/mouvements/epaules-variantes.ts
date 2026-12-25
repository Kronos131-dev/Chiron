import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  EN_DEGRES,
  Repetition,
  enCharniere,
  equilibrer,
  jalonner,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { Dossier, INCLINE, PETITS_DISQUES, dessiner, installer } from './bancs';
import { SUR_LE_VENTRE, VENTRAL } from './bras';
import {
  ASSIS_AU_SOL,
  BUSTE_A_PLAT,
  EPAULES,
  FACE_A_FACE,
  OISEAU,
  SOCLE_DU_LANDMINE,
  ouvrirDansLeDos,
  uneMain,
} from './epaules';
import { HALTEROPHILIE } from './halterophilie';
import {
  Arc,
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  coudeSous,
  enArc,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
  plierLeCoude,
} from './membres';
import {
  MAIN_LIBRE,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  bancVentral,
  renverse,
  surLeBuste,
} from './postures';
import {
  ASSIS_ADOSSE,
  ASSISE_DROITE,
  DEBOUT_GAINE,
  DERRIERE_LA_BARRE,
  FRONTALE,
  LATERALE,
  LEVER,
  OUVRIR,
  PENCHE_VERS_L_AVANT,
  POUSSER,
  auDessusDesEpaules,
  developperAuDessus,
  lateralement,
} from './poussee';
import { ACCROCHE_DEVANT, TIRER, ouvrirBrasTendus, tenirLaSangle } from './sangles';
import { dUnSeulBras, surChaquePose } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const vuDuBuste = (arc: Arc): Bras => ({ ...enArc(arc), avecLeBuste: true });

// WHY: à plat ventre sur un banc incliné, rien ne tire vers le sol dans l'axe du buste. La charge
// lutte contre le deltoïde du début à la fin, sans point de repos en haut.
const dansLAxeDuBuste = (part: number): Pose => ({
  ...SUR_LE_VENTRE,
  tete: -14,
  omoplates: melanger(6, 2, part),
  bras: vuDuBuste({
    elevation: melanger(52, 166, part),
    plan: melanger(70, 40, part),
    flexion: selon(part, 138, 96, 44, 6),
    pli: [0, 1, 0.25],
    prise: PRONATION,
  }),
});

const PRISE_DES_OMOPLATES = 0.32;
const epaulesVersLeHaut = (part: number): Pose => {
  const pose = {
    ...installer(INCLINE, { pont: 8, omoplates: melanger(12, -16, part) }),
    haussement: 0,
  };
  const epaule = lEpaule(pose, 0);
  const z = lEpaule(installer(INCLINE, { pont: 8, omoplates: 0 }), 0)[2] + 0.02;
  return {
    ...pose,
    bras: {
      main: [PRISE_DES_OMOPLATES, hauteurBrasTendus(epaule, PRISE_DES_OMOPLATES, z), z],
      coude: [1, 0, 0.2],
      prise: PRONATION,
    },
  };
};

// WHY: la barre frôle le crâne et ne s'arrête jamais en haut. Elle ne monte que de ce qu'il faut pour
// passer la tête ; verrouiller les coudes ferait perdre la tension qui est tout l'exercice.
const passerLaTete = (part: number): Pose => {
  const pose = { ...ASSIS_ADOSSE, tete: selon(part, -6, -2, 4), haussement: selon(part, 0, 8, 2) };
  const devant = surLeThorax(pose, [0.21, 0.155]);
  const derriere = surLeThorax(pose, [0.31, -0.12]);
  const auDessus = surLeThorax(pose, [0.63, 0.02]);
  const angle = part * Math.PI;
  const haut = Math.sin(angle) ** 0.8;
  const main: Triplet = [
    0.44,
    melanger(melanger(devant[0], derriere[0], part), auDessus[0], haut),
    (devant[1] + derriere[1]) / 2 + ((devant[1] - derriere[1]) / 2) * Math.cos(angle),
  ];
  return {
    ...pose,
    bras: { main, coude: coudeSous(main, lEpaule(pose), [0.03, 1, 0]), prise: PRONATION },
  };
};

const cubain = (part: number): Pose => {
  const rotation = Math.min(1, part / 0.5);
  const pousse = Math.max(0, (part - 0.5) / 0.5);
  const angle = melanger(-90, 90, rotation) / EN_DEGRES;
  const pose = { ...DEBOUT_GAINE, omoplates: 8, haussement: 10 * pousse };
  return {
    ...pose,
    bras: {
      bras: [melanger(1, 0.36, pousse), melanger(-0.03, 1, pousse), 0.08],
      avant: [melanger(0.05, 0, pousse), Math.sin(angle), Math.cos(angle) + 0.05],
      coude: [1, 0, -0.1],
      prise: PRONATION,
    },
  };
};

const croixEtSquat = (part: number): Pose => {
  const flexion = surLesPieds({
    tibia: melanger(34, 1, Math.sin((part * Math.PI) / 2)),
    cuisse: melanger(93, 1, part),
    ecart: 0.19,
    ouverture: 20,
  });
  const pose = equilibrer({ ...flexion, dos: -5, bras: {} }, [0.18, melanger(0.12, 0, part)]);
  return {
    ...pose,
    tete: -(pose.penche ?? 0) * 0.45,
    omoplates: melanger(-8, 8, part),
    bras: enArc({
      elevation: 90,
      plan: melanger(2, 90, part),
      flexion: 7,
      pli: [-1 + part, 0, part],
      prise: melangerLesAxes(PAUMES_FACE_A_FACE, PRONATION, part),
    }),
  };
};

const PORTEE_DU_PENDULE = 0.55;
const enPendule = (part: number): Pose => {
  const cote = melanger(-1, 1, part);
  const leve = Math.abs(cote) ** 1.4;
  const angle = melanger(24, 112, leve) / EN_DEGRES;
  const versLeCote = Math.max(0, cote);
  const versLAutre = Math.max(0, -cote);
  return {
    bassin: [0, melanger(0.862, 0.89, leve), melanger(-0.05, 0, leve)],
    penche: melanger(12, 0, leve),
    torsion: -cote * 52,
    tete: -4,
    bras: surLeBuste(
      [
        0.05,
        1.42 - PORTEE_DU_PENDULE * Math.cos(angle),
        0.02 + PORTEE_DU_PENDULE * Math.sin(angle),
      ],
      [1, -0.3, 0],
      [0, 0.5, 1],
    ),
    jambe: {
      pied: [0.3, 0, 0],
      ouverture: 16 - 34 * versLAutre,
      talon: 30 * versLAutre,
      genou: [0.4, 0, 1],
    },
    jambeDroite: {
      pied: [0.3, 0, 0],
      ouverture: 16 - 34 * versLeCote,
      talon: 30 * versLeCote,
      genou: [0.4, 0, 1],
    },
  };
};

const RAYON_DU_LANDMINE = 1.9;

// WHY: la jammer est une poussée de tout le corps. Les jambes lancent, les bras finissent : la barre
// ne quitte l'épaule qu'une fois les hanches ouvertes.
const jammer =
  (seul: boolean) =>
  (part: number): Pose => {
    const jambes = Math.min(1, part / 0.62);
    const pousse = Math.max(0, (part - 0.45) / 0.55);
    const angle = selon(part, 36, 40, 46, 55, 61) / EN_DEGRES;
    const appui = surLesPieds({
      tibia: melanger(26, 12, jambes),
      cuisse: melanger(66, -8, jambes),
      ecart: 0.17,
      z: -0.05,
      talon: 24 * pousse,
    });
    const pose: Appui = {
      ...appui,
      penche: melanger(30, 14, jambes),
      dos: -4,
      tete: melanger(-20, -12, jambes),
      haussement: 8 * pousse,
      omoplates: melanger(8, -8, pousse),
    };
    const x = seul ? melanger(0.24, 0.17, pousse) : 0.06;
    const main: Triplet = [
      x,
      SOCLE_DU_LANDMINE[1] + RAYON_DU_LANDMINE * Math.sin(angle),
      SOCLE_DU_LANDMINE[2] - RAYON_DU_LANDMINE * Math.cos(angle),
    ];
    const enPlace: Triplet = [x, ...surLeThorax(pose, [0.16, 0.2])];
    return {
      ...pose,
      bras: {
        main: melangerLesAxes(enPlace, main, Math.min(1, pousse * 1.2)),
        coude: melangerLesAxes([0.5, -1, 0], [0.8, -0.6, 0], pousse),
        prise: seul ? [0, 0.6, -1] : POUCES_EN_HAUT,
      },
      ...(seul && { brasDroit: MAIN_SUR_LA_HANCHE }),
    };
  };

const RONDIN: Decor[] = [
  {
    type: 'tige',
    de: { os: 'mains', ecart: [-0.62, 0, 0.02] },
    a: { os: 'mains', ecart: [0.62, 0, 0.02] },
    rayon: 0.115,
    matiere: 'bois',
  },
  ...[1, -1].map<Decor>((cote) => ({
    type: 'tige',
    de: { os: 'mains', ecart: [cote * 0.6, 0, 0.02] },
    a: { os: 'mains', ecart: [cote * 0.88, 0, 0.02] },
    rayon: 0.025,
  })),
];

const EPAULE_SOUS_LA_BARRE = 0.24;
const DE_PROFIL: Appui = (() => {
  const { bassin, ...reste } = ASSIS_ADOSSE;
  return {
    ...reste,
    bassin: [0, bassin[1], EPAULE_SOUS_LA_BARRE],
    penche: 0,
    dos: -2,
    lacet: 90,
    jambe: {
      cuisse: [0.18, 0, 1],
      tibia: [0.03, -1, 0.05],
      pointe: [0.15, 0, 1],
      avecLeBassin: true,
    },
  };
})();
const pousserDeProfil = (part: number): Pose => {
  const pose = { ...DE_PROFIL, haussement: selon(part, 0, 2, 9) };
  const [, y] = lEpaule({ ...pose, lacet: 0 } as Appui);
  return {
    ...pose,
    bras: {
      main: [0.012, melanger(y + 0.06, y + 0.565, part), 0],
      coude: [0.5, -1, 0],
      prise: PRONATION,
    },
    brasDroit: {
      main: [0.23, 0.92, 0.28],
      coude: [1, 0.1, -0.5],
      avecLeBuste: true,
      paume: [-0.2, -0.3, 1],
    },
  };
};

const AU_SOL_DES_DEUX_MAINS = (part: number): Pose => {
  const pose = { ...ASSIS_AU_SOL, haussement: selon(part, 0, 2, 9) };
  return { ...pose, bras: auDessusDesEpaules(pose, part, { ...FACE_A_FACE, ecartEnHaut: 0.22 }) };
};

const leverDevant = (part: number): Pose => ({
  ...DEBOUT_GAINE,
  haussement: selon(part, -4, 0, 9),
  bras: enArc({ ...FRONTALE(part), elevation: melanger(16, 172, part) }),
});

const LARGEUR_DE_PRISE = 0.2;
const BRAS_PRESQUE_TENDU = 0.578;
const leverLaBarreAuZenith = (part: number): Pose => {
  const pose = { ...DERRIERE_LA_BARRE, haussement: selon(part, -4, 0, 10) };
  const angle = melanger(22, 176, part) / EN_DEGRES;
  const [large, haut, devant] = lEpaule(pose, -Math.cos(angle));
  const rayon = Math.sqrt(BRAS_PRESQUE_TENDU ** 2 - (LARGEUR_DE_PRISE - large) ** 2);
  return {
    ...pose,
    bras: {
      main: [LARGEUR_DE_PRISE, haut - rayon * Math.cos(angle), devant + rayon * Math.sin(angle)],
      coude: [1, -Math.sin(angle), -Math.cos(angle)],
      prise: PRONATION,
    },
  };
};

const EN_LATERAL = (part: number): Pose => ({
  ...PENCHE_VERS_L_AVANT,
  haussement: selon(part, -4, -4, 0),
  bras: enArc(LATERALE(part)),
});
const EN_FRONTAL = (part: number): Pose => ({
  ...PENCHE_VERS_L_AVANT,
  haussement: selon(part, -4, -4, 0),
  bras: enArc({ ...FRONTALE(part), elevation: melanger(9, 88, part) }),
});
const DU_COTE_VERS_LE_DEVANT = (part: number): Pose => ({
  ...PENCHE_VERS_L_AVANT,
  bras: enArc({ ...LATERALE(1), plan: melanger(66, 6, part), prise: PRONATION }),
});

const aller = (chemin: (part: number) => Pose, duree: number, pause = 0.2): Cle => ({
  duree,
  pause,
  effort: 'concentrique',
  par: jalonner(chemin),
  pose: chemin(1),
});
const retour = (chemin: (part: number) => Pose, duree: number, pause = 0.15): Cle => ({
  duree,
  pause,
  effort: 'excentrique',
  par: jalonner((part) => chemin(1 - part)),
  pose: chemin(0),
});

const BANC_VENTRAL_PLAT: Decor = { type: 'banc', de: [0, 0.72, -0.12], a: [0, 0.72, 0.62] };
const A_PLAT_VENTRE: Appui = {
  bassin: [0, 0.865, 0],
  penche: 90,
  tete: -10,
  jambe: {
    cuisse: [0.1, -0.3, -1],
    tibia: [0.03, -0.55, -1],
    pointe: [0, -1, -0.3],
    genou: [0, -1, 0.3],
  },
};
const PEU_INCLINE: Appui = { ...SUR_LE_VENTRE, bassin: [0, 0.83, -0.12], penche: 72, tete: -12 };
const TIENT_LE_BANC: Bras = {
  main: [0.2, 1.36, 0.36],
  coude: [1, 0, 0.2],
  avecLeBuste: true,
  paume: [-1, 0, 0.2],
};

export const SUR_LE_COTE: Appui = {
  bassin: [0, 0.6, 0],
  roulis: 90,
  jambe: { cuisse: [0.02, -1, 0.35], tibia: [0, -1, -0.45], avecLeBassin: true },
};
const BANC_EN_TRAVERS: Decor = { type: 'banc', de: [-0.75, 0.4, 0], a: [0.95, 0.4, 0] };
export const TETE_SUR_LE_BRAS: Bras = {
  bras: [0.12, 1, 0.12],
  avant: [-0.5, 0.35, 0.9],
  avecLeBuste: true,
  paume: [-0.5, 0.4, 0.8],
};
const coteCouche = (geste: (part: number) => Bras, tempo: Repetition = LEVER): Cle[] =>
  repeter(
    (part) => ({
      ...SUR_LE_COTE,
      bras: { ...geste(part), avecLeBuste: true },
      brasDroit: TETE_SUR_LE_BRAS,
    }),
    tempo,
  );

const tournerCouche = (part: number): Bras => {
  const angle = melanger(-58, 58, part) / EN_DEGRES;
  return {
    bras: [0.1, -1, 0.02],
    avant: [Math.sin(angle), 0, Math.cos(angle)],
    coude: [0, 0, -1],
    prise: POUCES_EN_HAUT,
  };
};

const COTE_INCLINE: Appui = {
  bassin: [-0.02, 0.56, 0],
  roulis: 52,
  tete: 0,
  jambe: { pied: [0.16, 0, 0.4], genou: [0.1, 1, 0.6] },
  jambeDroite: { pied: [0.04, 0, 0.36], genou: [0.1, 1, 0.6] },
};
const DOSSIER_DE_COTE: Decor[] = [
  { type: 'banc', de: [-0.26, 0.4, 0.06], a: [0.2, 0.4, 0.06] },
  { type: 'banc', de: [0.02, 0.36, 0], a: [-0.7, 0.92, 0], dossier: true },
];

const PENCHE_ACCROCHE: Appui = {
  bassin: [0.2, 0.9, 0],
  roulis: -14,
  jambe: { pied: [0.09, 0, -0.02], genou: [0.1, 0, 1] },
};
const MONTANT: Decor = {
  type: 'tige',
  de: [-0.38, 0, 0.02],
  a: [-0.38, 2.2, 0.02],
  rayon: 0.03,
  matiere: 'fonte',
};
const sEcarter = (part: number): Pose => ({
  ...PENCHE_ACCROCHE,
  haussement: 0,
  bras: {
    ...enArc({ elevation: melanger(6, 92, part), plan: 78, flexion: 10, prise: POUCES_DEVANT }),
    avecLeBuste: true,
  },
  brasDroit: { main: [0.38, 1.36, 0.02], coude: [0.2, -1, 0], prise: POUCES_EN_HAUT },
});

const degainer = (part: number): Bras => {
  const depart: Triplet = [-0.42, -1, 0.42];
  const arrivee: Triplet = [0.62, 1, 0.12];
  const milieu: Triplet = [0.12, 0.05, 1];
  const bras = [0, 1, 2].map((axe) =>
    selon(part, depart[axe], milieu[axe], arrivee[axe]),
  ) as Triplet;
  return {
    bras,
    avant: bras.map((axe, rang) => axe + [-0.1, 0.05, 0.1][rang] * (1 - part)) as Triplet,
    coude: [0.5, -0.3, -1],
    prise: melangerLesAxes([-0.4, -1, 0.3], [0.2, 0.3, -1], part),
  };
};

const COUDE_SUR_LE_GENOU: Bras = {
  main: [0.2, 0.58, 0.1],
  coude: [0.6, 0.5, 0.8],
  paume: [-0.2, -0.9, 0.4],
};

const conduire = (part: number): Pose => {
  const angle = melanger(-78, 78, part) / EN_DEGRES;
  const centre = { y: 1.38, z: 0.5 };
  const rayon = 0.165;
  const main = (cote: number): Triplet => [
    rayon * Math.cos(angle),
    centre.y + cote * rayon * Math.sin(angle),
    centre.z,
  ];
  return {
    ...DEBOUT_GAINE,
    omoplates: -4,
    bras: {
      main: main(1),
      coude: [0.7, -0.8, -0.2],
      prise: [-Math.sin(angle), Math.cos(angle), 0],
    },
    brasDroit: {
      main: main(-1),
      coude: [0.7, -0.8, -0.2],
      prise: [Math.sin(angle), Math.cos(angle), 0],
    },
  };
};
const DISQUE_VOLANT: Decor[] = [
  {
    type: 'tige',
    de: { os: 'mains', ecart: [0, 0, -0.018] },
    a: { os: 'mains', ecart: [0, 0, 0.018] },
    rayon: 0.18,
    matiere: 'fonte',
  },
];

const arcAuSol = (part: number): Pose => {
  const pose = installer({ penche: 90, pied: [0, -0.035, 0.2], longueur: 0 } as Dossier, {
    pont: 2,
    omoplates: 0,
    jambe: { pied: [0.13, 0, 0.45], genou: [0.1, 1, 0.3] },
  });
  return {
    ...pose,
    haussement: 0,
    bras: vuDuBuste({
      elevation: melanger(24, 172, part),
      plan: 6,
      flexion: 8,
      pli: [0, 1, 0.4],
      prise: PRONATION,
    }),
  };
};

export const TRAINEAU_DEVANT: Triplet = [0.14, 0.24, 2.0];
export const TRAINEAU: Decor[] = [
  { type: 'caisson', lieu: [0, 0.05, 2.25], taille: [0.55, 0.05, 0.8] },
  { type: 'tige', de: [0, 0.05, 2.3], a: [0, 0.2, 2.3], rayon: 0.2, matiere: 'fonte' },
  { type: 'tige', de: [0, 0.05, 2.3], a: [0, 0.5, 2.3], rayon: 0.024 },
];

export const EPAULES_VARIANTES = differer({
  developpeVentral: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [bancVentral(VENTRAL, 48)],
    cles: repeter(dansLAxeDuBuste, POUSSER),
  }),
  pousseeDOmoplates: () => ({
    porte: 'mains',
    azimut: 60,
    disques: PETITS_DISQUES,
    decor: dessiner(INCLINE),
    cles: repeter(epaulesVersLeHaut, { ...LEVER, aller: 0.9, retour: 1.3, enHaut: 0.6 }),
  }),
  bradford: () => ({
    porte: 'mains',
    azimut: 62,
    disques: PETITS_DISQUES,
    decor: dessiner(ASSISE_DROITE),
    cles: repeter(passerLaTete, {
      aller: 1.5,
      retour: 1.5,
      enHaut: 0.1,
      enBas: 0.1,
      paliers: 9,
      effortAller: 'concentrique',
      effortRetour: 'concentrique',
    }),
  }),
  cubain: () => ({
    porte: 'mains',
    azimut: 28,
    cles: repeter(cubain, { aller: 1.9, retour: 2.2, enHaut: 0.25, enBas: 0.25, paliers: 9 }),
  }),
  croixEtSquat: () => ({
    porte: 'mains',
    azimut: 30,
    cles: repeter(croixEtSquat, { ...POUSSER, retour: 1.8 }),
  }),
  penduleLateral: () => ({
    porte: 'jointes',
    azimut: 16,
    cles: repeter(enPendule, {
      aller: 0.95,
      retour: 0.95,
      enHaut: 0.2,
      enBas: 0.2,
      paliers: 7,
      effortAller: 'explosif',
      effortRetour: 'explosif',
    }),
  }),
  jammer: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: SOCLE_DU_LANDMINE,
    cles: repeter(jammer(false), { ...POUSSER, aller: 0.7, effortAller: 'explosif', paliers: 7 }),
  }),
  jammerUnBras: () => ({
    porte: 'mains',
    azimut: 60,
    ancre: [0.12, 0.03, 1.7],
    cles: repeter(jammer(true), { ...POUSSER, aller: 0.7, effortAller: 'explosif', paliers: 7 }),
  }),
  leveeDeRondin: () => ({
    azimut: 58,
    decor: RONDIN,
    cles: surChaquePose(HALTEROPHILIE.epauleDeveloppeBarre, (pose) => {
      const { main = [0.3, 1, 0], coude } = pose.bras;
      return {
        ...pose,
        bras: {
          main: [0.22, main[1] + 0.02, main[2] + 0.1],
          coude,
          prise: [-0.25, 0, -1],
        },
      };
    }).cles,
  }),
  clocheDeCirque: () =>
    surChaquePose(
      { porte: 'mains', cles: HALTEROPHILIE.epauleDeveloppeBarre.cles },
      (pose) => {
        const { main = [0.3, 1, 0], coude } = pose.bras;
        const leve = Math.max(0, Math.min(1, (main[1] - 0.45) / 0.8));
        const bras: Bras = {
          main: [melanger(0.05, 0.27, leve), main[1], main[2] + 0.03],
          coude,
          prise: PAUMES_FACE_A_FACE,
        };
        const deuxiemeMain: Bras = {
          main: [melanger(0.05, 0.12, leve), main[1], main[2] + 0.09],
          coude: [1, 0.2, -0.3],
          paume: [0, 0.2, 1],
        };
        return { ...pose, bras, brasDroit: main[1] < 1.15 ? deuxiemeMain : MAIN_LIBRE };
      },
      { azimut: 40, gabarit: 1.7 },
    ),
  developpeUnBrasOuvert: () => ({
    porte: 'mains',
    azimut: 24,
    cles: repeter((part) => {
      const pose = {
        ...DEBOUT_GAINE,
        haussement: selon(part, 0, 2, 9),
        flanc: selon(part, 0, -1, -3),
      };
      return {
        ...pose,
        bras: auDessusDesEpaules(pose, part, { plan: 88, bas: 62, ecartEnHaut: 0.25 }),
        brasDroit: MAIN_SUR_LA_HANCHE,
      };
    }, POUSSER),
  }),
  developpeGuideDeProfil: () => ({
    porte: 'mains',
    azimut: -42,
    decor: [{ type: 'banc', de: [-0.3, 0.4, 0.24], a: [0.3, 0.4, 0.24] }],
    cles: repeter(pousserDeProfil, POUSSER),
  }),
  developpeZ: () => ({ porte: 'mains', azimut: 40, cles: repeter(AU_SOL_DES_DEUX_MAINS, POUSSER) }),
  maintienAuDessus: () => ({
    porte: 'mains',
    azimut: 35,
    cles: [{ duree: 1, pose: developperAuDessus(DEBOUT_GAINE)[1].pose }],
  }),
  leveesEnI: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: ACCROCHE_DEVANT,
    cles: repeter(
      tenirLaSangle(
        ACCROCHE_DEVANT,
        renverse,
        42,
        ouvrirBrasTendus([-0.04, 1, 0.14], [PRONATION, PRONATION]),
      ),
      TIRER,
    ),
  }),
  crucifix: () => ({
    porte: 'mains',
    azimut: 16,
    cles: [
      {
        duree: 1,
        pose: {
          ...DEBOUT_GAINE,
          bras: enArc({ elevation: 91, plan: 84, flexion: 3, prise: POUCES_DEVANT }),
        },
      },
    ],
  }),

  frontalePuisLaterale: () => ({
    porte: 'mains',
    azimut: 34,
    cles: [
      retour(EN_LATERAL, 1.6),
      aller(EN_FRONTAL, 1.1),
      retour(EN_FRONTAL, 1.6),
      aller(EN_LATERAL, 1.1),
    ],
  }),
  lateralePuisDevant: () => ({
    porte: 'mains',
    azimut: 34,
    cles: [
      retour(EN_FRONTAL, 1.7),
      aller(EN_LATERAL, 1.1),
      { ...aller(DU_COTE_VERS_LE_DEVANT, 0.9), effort: 'tenue' },
    ],
  }),
  elevationFrontaleComplete: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(leverDevant, { ...LEVER, aller: 1.7, retour: 2.2, paliers: 7 }),
  }),
  elevationFrontaleBarreComplete: () => ({
    porte: 'mains',
    azimut: 60,
    disques: 0.13,
    cles: repeter(leverLaBarreAuZenith, { ...LEVER, aller: 1.7, retour: 2.2, paliers: 9 }),
  }),
  elevationLateraleComplete: () => ({
    porte: 'mains',
    azimut: 18,
    decor: [TABOURET],
    cles: lateralement(
      { ...assis(), penche: 4, tete: -3 },
      (part) => ({
        elevation: melanger(9, 170, part),
        plan: melanger(68, 86, part),
        flexion: 12,
        pli: [0, 0.1, 1],
        prise: [selon(part, 0, -0.3, -1, -1), 0, selon(part, 1, 1, 0.4, 0)],
      }),
      { ...LEVER, aller: 1.7, retour: 2.2, paliers: 9 },
    ),
  }),
  elevationFrontaleInclinee: () => ({
    porte: 'mains',
    azimut: 62,
    decor: dessiner(INCLINE),
    cles: repeter((part) => {
      const pose = installer(INCLINE, { pont: 6, omoplates: 2 });
      const angle = melanger(58, 98, part) / EN_DEGRES;
      return {
        ...pose,
        haussement: -4,
        bras: {
          bras: [0.08, -Math.cos(angle), Math.sin(angle)],
          avant: [0.0, -Math.cos(angle) + 0.1, Math.sin(angle)],
          coude: [1, -0.4, -0.2],
          prise: PRONATION,
        },
      };
    }, LEVER),
  }),
  elevationDevantVentrale: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [bancVentral(VENTRAL, 48)],
    cles: repeter(
      (part) => ({
        ...SUR_LE_VENTRE,
        haussement: selon(part, 0, 0, 6),
        bras: plierLeCoude(SUR_LE_VENTRE, {
          bras: [
            0,
            -Math.cos(melanger(4, 118, part) / EN_DEGRES),
            Math.sin(melanger(4, 118, part) / EN_DEGRES),
          ],
          flexion: 5,
          vers: [0, 1, 0.3],
          ecart: 0.27,
          prise: PRONATION,
        }),
      }),
      LEVER,
    ),
  }),
  oiseauCouche: () => ({
    porte: 'mains',
    azimut: 34,
    decor: [BANC_VENTRAL_PLAT],
    cles: ouvrirDansLeDos(A_PLAT_VENTRE, (part) => ({
      ...OISEAU(part),
      elevation: melanger(6, 88, part),
    })),
  }),
  oiseauCoucheUnBras: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 34,
        decor: [BANC_VENTRAL_PLAT],
        cles: ouvrirDansLeDos(A_PLAT_VENTRE),
      },
      TIENT_LE_BANC,
    ),
  oiseauInclineUnBras: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 34,
        decor: [bancVentral([0, 0.83, -0.12], 72)],
        cles: ouvrirDansLeDos(PEU_INCLINE),
      },
      TIENT_LE_BANC,
    ),
  oiseauInclineTourne: () => ({
    porte: 'mains',
    azimut: 34,
    decor: [bancVentral([0, 0.82, -0.14], 62)],
    cles: ouvrirDansLeDos({ ...SUR_LE_VENTRE, bassin: [0, 0.82, -0.14], penche: 62 }, (part) => ({
      ...OISEAU(part),
      flexion: melanger(14, 22, part),
      prise: melangerLesAxes(PRONATION, [0.5, 0.2, 1], part),
    })),
  }),
  oiseauPoulieUnBras: () => ({
    porte: 'mains',
    azimut: 30,
    ancre: [-0.95, 0.14, 0.18],
    ancreUnique: true,
    cles: dUnSeulBras({ cles: ouvrirDansLeDos(BUSTE_A_PLAT) }, COUDE_SUR_LE_GENOU).cles,
  }),
  oiseauMachineUnBras: () =>
    dUnSeulBras(EPAULES.oiseauMachine, {
      bras: [0.2, -1, 0.3],
      avant: [-0.1, -0.3, 1],
      paume: [-0.2, -0.3, 1],
    }),
  oiseauBandes: () => ({
    porte: 'jointes',
    azimut: 28,
    ancre: [0.06, 1.42, 1.5],
    cles: EPAULES.oiseauPoulie.cles,
  }),
  oiseauTraineau: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: TRAINEAU_DEVANT,
    sansColonne: true,
    decor: TRAINEAU,
    cles: repeter(
      (part) => ({
        ...enCharniere(16, { tibia: 10 }),
        tete: -8,
        omoplates: melanger(-10, 14, part),
        bras: enArc({
          elevation: melanger(66, 80, part),
          plan: melanger(4, 92, part),
          flexion: 10,
          pli: [-1 + part, 0, part],
          prise: POUCES_EN_HAUT,
        }),
      }),
      OUVRIR,
    ),
  }),
  rotationExterneCouchee: () => ({
    porte: 'mains',
    azimut: 16,
    decor: [BANC_EN_TRAVERS],
    cles: coteCouche(tournerCouche),
  }),
  elevationLateraleInclinee: () => ({
    porte: 'mains',
    azimut: 14,
    decor: DOSSIER_DE_COTE,
    cles: repeter(
      (part) => ({
        ...COTE_INCLINE,
        bras: vuDuBuste({
          elevation: melanger(-6, 84, part),
          plan: 74,
          flexion: 10,
          prise: POUCES_DEVANT,
        }),
        brasDroit: {
          bras: [0.1, -0.6, 0.7],
          avant: [-0.4, 0.2, 0.9],
          avecLeBuste: true,
          paume: [-0.4, 0.2, 0.9],
        },
      }),
      LEVER,
    ),
  }),
  elevationLateralePenchee: () => ({
    porte: 'mains',
    azimut: 18,
    ancre: [-0.36, 0.12, 0.12],
    ancreUnique: true,
    sansColonne: true,
    decor: [MONTANT],
    cles: repeter(sEcarter, LEVER),
  }),
  elevationDiagonaleBande: () => ({
    porte: 'mains',
    azimut: 24,
    ancre: [-0.7, 0.1, 0.1],
    ancreUnique: true,
    cles: uneMain(DEBOUT_GAINE, degainer, MAIN_LIBRE, { ...LEVER, aller: 1.3 }),
  }),
  volantDeVoiture: () => ({
    azimut: 24,
    decor: DISQUE_VOLANT,
    cles: repeter(conduire, {
      aller: 1.2,
      retour: 1.2,
      enBas: 0.15,
      enHaut: 0.15,
      paliers: 7,
      effortAller: 'concentrique',
      effortRetour: 'concentrique',
    }),
  }),
  elevationPuisPullover: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(arcAuSol, { ...LEVER, aller: 1.8, retour: 2.1, paliers: 7 }),
  }),
  pousseeDansLesSangles: () => ({
    porte: 'chevilles',
    azimut: 70,
    ancre: [0.1, 2.3, -0.35],
    cles: repeter((part) => {
      const pose = {
        penche: 158,
        dos: 2,
        tete: melanger(-20, -10, part),
        haussement: melanger(0, 10, part),
        bassin: [0, 0, 0] as Triplet,
      };
      const [, y, z] = lEpaule(pose, 1);
      const hauteur = melanger(0.3, 0.545, part);
      const mains: Triplet = [0.32, 0.045, 0.3];
      return {
        ...pose,
        bassin: [0, hauteur - y, mains[2] - 0.05 - z],
        bras: { main: mains, coude: [0.85, 0.2, -0.7], paume: [0, 0, 1] },
        jambe: {
          cuisse: [0.04, -0.06, -1],
          tibia: [0, -0.08, -1],
          genou: [0, -1, 0],
          pointe: [0, -1, -0.25],
        },
      };
    }, POUSSER),
  }),
});
