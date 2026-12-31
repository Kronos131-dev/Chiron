import { differer } from '../differe';
import { Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, Repetition, jalonner, melanger, repeter, resoudre, selon } from './appuis';
import { AU_SOL, DECLINE, PETITS_DISQUES, PLAT, dessiner, installer } from './bancs';
import {
  AU_PUPITRE,
  AVEC_UNE_PAUSE_EN_HAUT,
  BRAS,
  BANC_BAS,
  COUDE_SUR_LA_CUISSE,
  EN_ARRIERE,
  EN_PRONATION,
  EN_SUPINATION,
  ETENDRE,
  FLECHIR,
  PENCHE_EN_AVANT,
  PUPITRE,
  SUR_LE_PUPITRE,
  SUR_LE_VENTRE,
  VENTRAL,
  etendre,
  flechirLibre,
  tenirUneBarre,
  pouceNeutre,
} from './bras';
import { A_CINQUANTE_DU_SOL, selonLesCoudesAdosse } from './flexions';
import { CURL_INTERIEUR } from './releves-des-bras';
import {
  Charniere,
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  lEpaule,
  melangerLesAxes,
  replier,
} from './membres';
import {
  MAIN_LIBRE,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  bancVentral,
  debout,
  enPlanche,
} from './postures';
import { ASSISE_DROITE, ASSIS_ADOSSE, DEBOUT_GAINE, DERRIERE_LA_BARRE } from './poussee';
import { ACCROCHE_AU_DESSUS, tenirLaSangle, tricepsAuxSangles } from './sangles';
import { aGenoux } from './tronc';
import { avecDecor, dUnSeulBras, surChaquePose } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const LENTEMENT: Repetition = { ...ETENDRE, retour: 1.9 };

const couche = (dossier = PLAT): Appui =>
  installer(dossier, { pont: dossier === DECLINE ? 6 : 12, omoplates: 2 });

const extensionCouchee = (
  prise: Triplet | 'neutre' | number,
  vers: Triplet = [0, -0.24, -1],
  bras: Triplet = [-0.02, 1, -0.2],
  dossier = PLAT,
): Geste => ({
  porte: 'mains',
  azimut: 58,
  decor: dessiner(dossier),
  cles: repeter((part) => {
    const flexion = melanger(108, 4, part);
    const pouce = Array.isArray(prise) ? prise : pouceNeutre(bras, flexion, vers);
    return {
      ...couche(dossier),
      bras: {
        ...replier(bras, flexion, pouce, vers),
        ...(typeof prise === 'number' && { pronation: prise }),
      },
    };
  }, LENTEMENT),
});

const MAIN_AU_TRICEPS: Bras = {
  main: [-0.17, 1.4, 0.27],
  coude: [0.7, -0.6, 0.5],
  avecLeBuste: true,
  paume: [-0.9, 0.3, 0.2],
};

const RECUL_DU_COUDE = 0.06;
const enKickback = (part: number): Bras =>
  replier(
    [RECUL_DU_COUDE, 0.06, -1],
    melanger(92, 4, part),
    melangerLesAxes(POUCES_DEVANT, [0, -1, 0], part),
    [0, -1, 0],
  );
const ASSIS_PENCHE: Appui = {
  ...assis({ bassin: [0, 0.518, 0.02] }),
  penche: 57,
  dos: 8,
  tete: -18,
  jambe: { pied: [0.13, 0, 0.36], ouverture: 6, genou: [0.05, 1, 0.5] },
};
const MAIN_SUR_LE_GENOU: Bras = {
  main: [0.13, 0.56, 0.42],
  coude: [0.7, 0.4, 0.5],
  paume: [-0.2, -0.7, 0.6],
};

const BANC_EN_TRAVERS: Decor = { type: 'banc', de: [-0.5, 0.4, 0.6], a: [0.5, 0.4, 0.6] };
const TETE_SUR_LE_BANC: Appui = { ...aGenoux(-6), penche: 84, dos: 2, tete: -4 };

const TRICEPS_CALES: Decor[] = [
  ...dessiner(ASSISE_DROITE),
  { type: 'banc', de: [0, 0.98, 0.3], a: [0, 0.82, 0.62], largeur: 0.52 },
];

const HAUTEUR_DE_LA_BARRE = 1.11;
const BARRE_AU_RACK = 0.26;

// WHY: ce sont les coudes qui plient, pas les épaules. La tête passe sous la barre pendant que le
// corps, d'un seul bloc, descend autour des orteils.
const pousserLaBarre = (part: number): Pose => {
  const main: Triplet = [0.19, HAUTEUR_DE_LA_BARRE, BARRE_AU_RACK];
  const flexion = melanger(98, 5, part);
  const portee = Math.sqrt(
    0.254 ** 2 + 0.3375 ** 2 + 2 * 0.254 * 0.3375 * Math.cos(flexion / EN_DEGRES),
  );
  const appui = (epaule: number) => {
    const { bras: _, ...corps } = enPlanche(epaule, { avance: -0.437 });
    return { ...corps, tete: -6 };
  };
  const hauteur = resoudre(
    (essai) => {
      const epaule = lEpaule(appui(essai), 0.6);
      return portee - Math.hypot(...epaule.map((axe, rang) => axe - main[rang]));
    },
    0.92,
    1.35,
  );
  return { ...appui(hauteur), bras: { main, coude: [0.15, -1, 0.7], prise: PRONATION } };
};

const extensionDeCoudeCroisee = (part: number): Bras => ({
  bras: [-0.12, -0.72, 0.7],
  avant: [
    selon(part, -0.92, -0.35, 0.42),
    selon(part, 0.5, -0.5, -0.88),
    selon(part, 0.35, 0.8, 0.35),
  ],
  coude: [0.6, -0.6, -0.3],
  prise: melangerLesAxes([0.35, 0.9, 0.1], [0.7, 0.4, 0.6], part),
});

const SERVIETTE: Decor = {
  type: 'tige',
  de: { os: 'mains', ecart: [0, 0, 0] },
  a: [0, 0.72, -0.46],
  rayon: 0.018,
  matiere: 'toile',
};

const surLesGenoux = (degres: number): Appui => ({
  ...aGenoux(degres),
  penche: degres,
  dos: -2,
  tete: -degres * 0.1,
});

const auPupitre = (prises: (part: number) => Triplet, plieA = 118): Geste => ({
  porte: 'mains',
  azimut: 60,
  decor: PUPITRE,
  cles: repeter(
    (part) => ({
      ...AU_PUPITRE,
      bras: replier(
        [0.02, SUR_LE_PUPITRE[1], SUR_LE_PUPITRE[2]],
        melanger(7, plieA, part),
        prises(part),
      ),
    }),
    FLECHIR,
  ),
});

const zottmanAuPupitre = (): Geste => {
  const lever =
    (prise: Triplet) =>
    (part: number): Pose => ({
      ...AU_PUPITRE,
      bras: replier([0.02, SUR_LE_PUPITRE[1], SUR_LE_PUPITRE[2]], melanger(7, 118, part), prise),
    });
  const [monter, descendre] = [lever(SUPINATION), lever(PRONATION)];
  return {
    porte: 'mains',
    azimut: 60,
    decor: PUPITRE,
    cles: [
      {
        duree: 0.5,
        pause: 0.1,
        effort: 'passage',
        par: [{ part: 0.5, pose: lever([0, 1, 0.6])(0) }],
        pose: monter(0),
      },
      { duree: 1.1, pause: 0.1, effort: 'concentrique', par: jalonner(monter), pose: monter(1) },
      {
        duree: 0.5,
        effort: 'passage',
        par: [{ part: 0.5, pose: lever([0, 1, -0.4])(1) }],
        pose: descendre(1),
      },
      {
        duree: 2.3,
        pause: 0.1,
        effort: 'excentrique',
        par: jalonner((part) => descendre(1 - part)),
        pose: descendre(0),
      },
    ],
  };
};

const DEVANT_SOI: Partial<Charniere> = { bras: [0.12, -1, 0.4] };
const SAC_DEVANT_SOI: Partial<Charniere> = { bras: [0.12, -1, 0.5] };
export const SAC_A_DOS: Decor[] = [
  {
    type: 'caisson',
    lieu: { os: 'mains', ecart: [0, -0.27, 0.02] },
    taille: [0.3, 0.4, 0.17],
    matiere: 'toile',
  },
  {
    type: 'tige',
    de: { os: 'mains', ecart: [-0.07, 0, 0] },
    a: { os: 'mains', ecart: [0.07, 0, 0] },
    rayon: 0.014,
    matiere: 'toile',
  },
];

const bandeDesMainsAuxPieds = (ecart: number): Decor[] =>
  [1, -1].map((cote) => ({
    type: 'tige',
    de: { os: 'mains', ecart: [cote * ecart, 0, 0] },
    a: [cote * 0.08, 0.02, 0.05],
    rayon: 0.009,
    matiere: 'caoutchouc',
  }));

const AU_SOL_JAMBES_TENDUES: Appui = installer(AU_SOL, {
  pont: 3,
  omoplates: 2,
  jambe: {
    cuisse: [0.09, 0.03, 1],
    tibia: [0.02, -0.02, 1],
    genou: [0, 1, 0],
    pointe: [0, 1, 0.1],
  },
});

const COUCHE_HAUT: Decor = { type: 'banc', de: [0, 0.83, -0.4], a: [0, 0.83, 0.4] };
const SUR_LE_BANC_HAUT: Appui = {
  bassin: [0, 0.975, -0.12],
  penche: 89,
  tete: -14,
  jambe: {
    cuisse: [0.08, -0.12, -1],
    tibia: [0, -0.3, -1],
    genou: [0, -1, 0],
    pointe: [0, -1, -0.4],
  },
};

const DISQUE_A_DEUX_MAINS: Decor[] = [
  {
    type: 'tige',
    de: { os: 'mains', ecart: [0, 0, -0.016], tourne: true },
    a: { os: 'mains', ecart: [0, 0, 0.016], tourne: true },
    rayon: 0.17,
    matiere: 'fonte',
  },
];

const PENCHE_BRAS_LIBRE: Appui = { ...PENCHE_EN_AVANT, penche: 62, tete: -22 };
const MAIN_SUR_LE_GENOU_DEBOUT: Bras = {
  main: [0.17, 0.6, 0.12],
  coude: [0.6, 0.5, 0.6],
  paume: [-0.2, -0.9, 0.4],
};

const DERRIERE_LE_DOSSIER: Decor = {
  type: 'banc',
  de: [0, 0.42, 0.72],
  a: [0, 1.04, 0.24],
  dossier: true,
  largeur: 0.34,
};
const DEBOUT_DERRIERE: Appui = {
  ...debout({ bassin: [0, 0.9, -0.06] }),
  penche: 16,
  tete: -4,
  jambe: { pied: [0.13, 0, 0.06], genou: [0.1, 0, 1] },
  jambeDroite: { pied: [0.14, 0, -0.34], talon: 18, genou: [0.1, 0, 1] },
};

// WHY: de côté à la sangle, le corps pivote sur le bord d'un pied. L'angle du corps est celui qui
// garde la sangle à sa longueur pendant que le coude plie.
const ACCROCHE_DE_COTE: Triplet = [1.45, 2.25, 0];
const curlDeCote = (() => {
  const corps = (degres: number): Appui => {
    const angle = degres / EN_DEGRES;
    const hauteur = melanger(0.903, 0.872, (degres - 9) / 15);
    return {
      bassin: [0.08 - hauteur * Math.sin(angle), hauteur * Math.cos(angle), 0],
      roulis: degres,
      oreille: -degres * 0.5,
      jambe: { pied: [0.17, 0, 0], ouverture: 4, genou: [0, 0, 1] },
      jambeDroite: { pied: [0.01, 0, 0], ouverture: 4, genou: [0, 0, 1] },
    };
  };
  const bras = (part: number): Bras => ({
    ...replier([1, 0.06, 0.06], melanger(6, 118, part), [0, 0, -1], [0, 1, 0.1]),
    avecLeBuste: true,
  });
  return (part: number): Pose => ({
    ...corps(melanger(24, 9, part)),
    bras: bras(part),
    brasDroit: { ...MAIN_SUR_LA_HANCHE },
  });
})();

const UN_PIED_TENDU: Jambe = { pied: [0.09, 0.2, 0.62], talon: -50, genou: [0.1, 1, 0.4] };
const serviettes: Decor[] = [1, -1].map((cote) => ({
  type: 'tige',
  de: { os: cote > 0 ? 'mainG' : 'mainD' },
  a: { os: 'piedG', ecart: [0, -0.03, 0.09], tourne: true },
  rayon: 0.014,
  matiere: 'toile',
}));

const AVANT_BRAS_SUR_LES_CUISSES: Appui = {
  ...assis({ bassin: [0, 0.518, -0.06] }),
  penche: 40,
  dos: 14,
  tete: -14,
  jambe: { pied: [0.22, 0, 0.3], ouverture: 6, genou: [0.1, 1, 0.5] },
};
const POIGNET_AU_BORD_DU_GENOU: Triplet = [0.235, 0.585, 0.44];
const POIGNETS: Repetition = { aller: 0.9, retour: 1.4, enHaut: 0.4, enBas: 0.35 };

const avantBrasPose = (prise: Triplet, poignet: number, ecart = 0.235): Bras => ({
  main: [ecart, POIGNET_AU_BORD_DU_GENOU[1], POIGNET_AU_BORD_DU_GENOU[2]],
  coude: [0.5, -0.4, -1],
  auPoignet: true,
  prise,
  poignet,
});
const enroulerLePoignet = (part: number): Pose => ({
  ...AVANT_BRAS_SUR_LES_CUISSES,
  bras: avantBrasPose(SUPINATION, melanger(-52, 42, part)),
});
const releverLePoignet = (part: number): Pose => ({
  ...AVANT_BRAS_SUR_LES_CUISSES,
  bras: avantBrasPose(PRONATION, melanger(48, -48, part)),
});
const auxPoignets = (chemin: (part: number) => Pose, reste: Partial<Geste> = {}): Geste => ({
  porte: 'mains',
  azimut: 52,
  disques: 0.13,
  decor: [TABOURET],
  cles: repeter(chemin, POIGNETS),
  ...reste,
});
const AUTRE_AVANT_BRAS_AU_REPOS: Bras = {
  main: [0.2, 0.62, 0.32],
  coude: [0.8, 0.1, -0.8],
  paume: [-0.2, -0.35, 1],
};

const freinerSeul = (chemin: (part: number) => Pose, dessous: number): Geste => {
  const aidee = (part: number): Pose => {
    const pose = chemin(part);
    const hauteur = POIGNET_AU_BORD_DU_GENOU[1] + 0.05 * dessous + 0.05 * (part - 0.5);
    return {
      ...pose,
      torsion: 12,
      brasDroit: { main: [-0.15, hauteur, 0.47], coude: [0.9, -0.2, -0.4], paume: [-1, 0.1, 0.3] },
    };
  };
  const seule = (part: number): Pose => ({ ...chemin(part), brasDroit: AUTRE_AVANT_BRAS_AU_REPOS });
  return {
    porte: 'mains',
    azimut: 38,
    decor: [TABOURET],
    cles: [
      { duree: 1, pause: 0.3, effort: 'passage', par: jalonner(aidee, 3), pose: aidee(1) },
      { duree: 0.5, pause: 0.2, effort: 'tenue', pose: seule(1) },
      {
        duree: 3.6,
        pause: 0.2,
        effort: 'excentrique',
        par: jalonner((part) => seule(1 - part)),
        pose: seule(0),
      },
      { duree: 0.6, pause: 0.1, effort: 'passage', pose: aidee(0) },
    ],
  };
};

const DERRIERE_LES_FESSIERS: Bras = {
  main: [0.27, 0.86, -0.2],
  coude: [0.5, 0, -1],
  prise: PRONATION,
};

const tournerLAvantBras = (part: number): Triplet => {
  const angle = melanger(0, Math.PI, part);
  return [-Math.cos(angle), Math.sin(angle), 0];
};
const COUDE_AU_CORPS_A_90: Pick<Bras, 'bras' | 'avant' | 'coude'> = {
  bras: [0.08, -1, 0.02],
  avant: [0, 0, 1],
  coude: [0, -1, -0.4],
};

const ROULEAU: Decor[] = [
  {
    type: 'tige',
    de: { os: 'mains', ecart: [-0.24, 0, 0] },
    a: { os: 'mains', ecart: [0.24, 0, 0] },
    rayon: 0.017,
  },
  { type: 'tige', de: { os: 'mains' }, a: { os: 'objet' }, rayon: 0.005, matiere: 'toile' },
  {
    type: 'tige',
    de: { os: 'objet', ecart: [-0.03, 0, 0] },
    a: { os: 'objet', ecart: [0.03, 0, 0] },
    rayon: 0.11,
    matiere: 'fonte',
  },
];
const TOURS_DE_POIGNET = 6;
const enroulerLaCorde = (): Geste => {
  const pose = (hauteur: number, gauche: number): Pose => ({
    ...DEBOUT_GAINE,
    objet: [0, hauteur, 0.6],
    vol: 1,
    bras: { ...replier([0.0, 0, 1], 4, PRONATION, [0, 1, 0]), poignet: gauche },
    brasDroit: { ...replier([0.0, 0, 1], 4, PRONATION, [0, 1, 0]), poignet: -gauche },
  });
  const tours = (de: number, a: number) =>
    Array.from({ length: TOURS_DE_POIGNET * 2 }, (_, rang) => {
      const part = (rang + 1) / (TOURS_DE_POIGNET * 2);
      return { part, pose: pose(melanger(de, a, part), rang % 2 ? -34 : 34) };
    });
  const [monte, descend] = [tours(0.42, 1.2), tours(1.2, 0.42)];
  return {
    azimut: 48,
    decor: ROULEAU,
    cles: [
      {
        duree: 4.2,
        pause: 0.2,
        effort: 'concentrique',
        par: monte.slice(0, -1),
        pose: monte[monte.length - 1].pose,
      },
      {
        duree: 4.2,
        pause: 0.2,
        effort: 'excentrique',
        par: descend.slice(0, -1),
        pose: descend[descend.length - 1].pose,
      },
    ],
  };
};

const tordreLaBarre = (): Geste => {
  const pose = (gauche: number, droite: number): Pose => ({
    ...DERRIERE_LA_BARRE,
    bras: { main: [0.23, 0.83, 0.2], coude: [0.5, 0, -1], prise: PRONATION, poignet: gauche },
    brasDroit: { main: [0.23, 0.83, 0.2], coude: [0.5, 0, -1], prise: PRONATION, poignet: droite },
  });
  return {
    porte: 'mains',
    azimut: 36,
    disques: PETITS_DISQUES,
    cles: [
      { duree: 0.7, pause: 0.1, effort: 'concentrique', pose: pose(-24, 8) },
      { duree: 0.7, pause: 0.1, effort: 'concentrique', pose: pose(8, -24) },
    ],
  };
};

const disqueDansLaMain = (main: 'mainG' | 'mainD', epaisseur = 0.018): Decor => {
  const cote = main === 'mainG' ? 1 : -1;
  return {
    type: 'tige',
    de: { os: main, ecart: [cote * (0.01 - epaisseur), -0.15, 0] },
    a: { os: main, ecart: [cote * (0.01 + epaisseur), -0.15, 0] },
    rayon: 0.16,
    matiere: 'fonte',
  };
};
const BRAS_LE_LONG: Bras = { bras: [0.16, -1, 0.0], avant: [0.05, -1, 0.05], prise: POUCES_DEVANT };

const COUDE_SUR_LE_BANC_VENTRAL: Appui = {
  bassin: [0, 0.865, 0],
  penche: 90,
  tete: -6,
  jambe: {
    cuisse: [0.1, -0.3, -1],
    tibia: [0.03, -0.55, -1],
    pointe: [0, -1, -0.3],
    genou: [0, -1, 0.3],
  },
};
const TETE_SUR_LA_MAIN: Bras = {
  bras: [0.7, 0.05, 0.7],
  avant: [-1, 0.0, 0.15],
  paume: [-1, 0, 0.1],
};
const BANC_VENTRAL_PLAT: Decor = { type: 'banc', de: [0, 0.72, -0.12], a: [0, 0.72, 0.62] };

const SUR_LE_COTE: Appui = {
  bassin: [0, 0.6, 0],
  roulis: 90,
  jambe: { cuisse: [0.02, -1, 0.35], tibia: [0, -1, -0.45], avecLeBassin: true },
};

const ecarterLesBarres = (part: number): Pose => {
  const ecart = melanger(0.24, 0.62, part);
  const epaule = 0.115 + Math.sqrt(Math.max(0.01, 0.55 ** 2 - (ecart - 0.26) ** 2));
  return {
    ...enPlanche(epaule, { avance: 0.04 }),
    omoplates: melanger(-8, 6, part),
    bras: { main: [ecart, 0.115, 0.47], coude: [1, 0.35, -0.3], prise: [0, 0, 1] },
  };
};
const BARRES_ROULANTES: Decor[] = (['mainG', 'mainD'] as const).flatMap<Decor>((os) => [
  { type: 'tige', de: { os, ecart: [0, 0, -0.32] }, a: { os, ecart: [0, 0, 0.32] }, rayon: 0.014 },
  {
    type: 'tige',
    de: { os, ecart: [0, 0, -0.29] },
    a: { os, ecart: [0, 0, -0.24] },
    rayon: 0.115,
    matiere: 'fonte',
  },
  {
    type: 'tige',
    de: { os, ecart: [0, 0, 0.24] },
    a: { os, ecart: [0, 0, 0.29] },
    rayon: 0.115,
    matiere: 'fonte',
  },
]);

export const BRAS_VARIANTES = differer({
  extensionCoucheePronation: () => extensionCouchee(PRONATION, [0.1, -0.1, -1]),
  extensionDeclineHalteres: () =>
    extensionCouchee('neutre', [0, -0.24, -1], [-0.02, 1, -0.24], DECLINE),
  extensionCoucheeUnBrasPronation: () =>
    dUnSeulBras(extensionCouchee(165, [-1, 0.05, -0.35], [0.02, 1, -0.04]), MAIN_AU_TRICEPS, {
      azimut: 30,
    }),
  extensionCoucheeUnBrasSupination: () =>
    dUnSeulBras(extensionCouchee(SUPINATION, [0, -0.1, -1], [0.02, 1, -0.04]), MAIN_AU_TRICEPS, {
      azimut: 40,
    }),
  extensionCoucheeCorde: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0, 0.35, -1.9],
    decor: dessiner(PLAT),
    cles: etendre(
      couche(),
      {
        ferme: 92,
        ouvert: 5,
        bras: [-0.12, 1, -0.06],
        vers: [0, -0.05, -1],
        ecart: 0.08,
        prise: 'neutre',
      },
      undefined,
      LENTEMENT,
    ),
  }),
  barreDerriereLaTete: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [{ type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.74] }],
    cles: etendre(
      couche(),
      {
        ferme: 88,
        ouvert: 4,
        bras: [-0.05, 0.42, -1],
        vers: [0, -1, -0.1],
        ecart: 0.17,
        prise: PRONATION,
      },
      undefined,
      LENTEMENT,
    ),
  }),
  barreAuMenton: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: dessiner(PLAT),
    cles: etendre(
      couche(),
      {
        ferme: 118,
        ouvert: 4,
        bras: [-0.04, 1, 0.2],
        vers: [0, 0.1, -1],
        ecart: 0.17,
        prise: PRONATION,
      },
      undefined,
      LENTEMENT,
    ),
  }),
  extensionMachine: () => ({
    porte: 'mains',
    azimut: 56,
    pivot: [0.37, 0.95, 0.38],
    decor: TRICEPS_CALES,
    cles: etendre(
      { ...ASSIS_ADOSSE, penche: 6, haussement: 2 },
      {
        ferme: 118,
        ouvert: 6,
        bras: [0.02, -0.5, 0.86],
        ecart: 0.24,
        prise: POUCES_EN_HAUT,
      },
    ),
  }),
  extensionAGenouxSurBanc: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: [0, 2.15, -0.5],
    decor: [BANC_EN_TRAVERS],
    cles: etendre(TETE_SUR_LE_BANC, {
      ferme: 112,
      ouvert: 6,
      bras: [-0.1, 0.06, 1],
      vers: [0, 1, 0],
      ecart: 0.1,
      prise: PRONATION,
    }),
  }),
  extensionTraineau: () => ({
    ...BRAS.extensionNuqueCorde,
    pourLaStatue: (squelette) => ({
      cles: BRAS.extensionNuqueCorde.pourLaStatue!(squelette).cles,
    }),
    ancre: [0, 0.14, -1.9],
    sansColonne: true,
    decor: [
      { type: 'caisson', lieu: [0, 0.05, -2.15], taille: [0.55, 0.05, 0.8] },
      { type: 'tige', de: [0, 0.05, -2.15], a: [0, 0.2, -2.15], rayon: 0.2, matiere: 'fonte' },
      { type: 'tige', de: [0, 0.05, -2.15], a: [0, 0.5, -2.15], rayon: 0.024 },
    ],
  }),
  extensionNuquePoulieUnBras: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: [0.2, 0.12, -0.75],
    ancreUnique: true,
    cles: etendre(
      DEBOUT_GAINE,
      { ferme: 122, bras: [-0.06, 1, 0.12], vers: EN_ARRIERE, prise: PRONATION },
      {
        main: [-0.2, 1.62, 0.17],
        coude: [0.5, 0, 1],
        avecLeBuste: true,
        paume: [-0.8, 0.5, -0.3],
      },
    ),
  }),
  extensionNuqueServiette: () => ({
    azimut: 66,
    decor: [SERVIETTE],
    cles: etendre(DEBOUT_GAINE, {
      ferme: 118,
      bras: [-0.2, 1, 0.12],
      vers: EN_ARRIERE,
      ecart: 0.05,
      prise: 'neutre',
    }),
  }),
  extensionCroiseePoulie: () => ({
    porte: 'mains',
    azimut: 20,
    ancre: [-0.95, 2.05, 0.15],
    ancreUnique: true,
    cles: repeter(
      (part) => ({ ...DEBOUT_GAINE, bras: extensionDeCoudeCroisee(part), brasDroit: MAIN_LIBRE }),
      ETENDRE,
    ),
  }),
  extensionSuspendueAGenoux: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: ACCROCHE_AU_DESSUS,
    cles: repeter(tenirLaSangle(ACCROCHE_AU_DESSUS, surLesGenoux, 26, tricepsAuxSangles), {
      aller: 1.8,
      retour: 1.1,
      enHaut: 0.3,
      enBas: 0.3,
      effortAller: 'excentrique',
      effortRetour: 'concentrique',
    }),
  }),
  extensionALaBarreFixe: () => ({
    azimut: 62,
    decor: [{ type: 'barreFixe', hauteur: HAUTEUR_DE_LA_BARRE, z: BARRE_AU_RACK, largeur: 1.5 }],
    cles: repeter(pousserLaBarre, LENTEMENT),
  }),
  kickbackUnBras: () =>
    dUnSeulBras({ porte: 'mains', azimut: 62, cles: BRAS.kickback.cles }, MAIN_SUR_LE_GENOU_DEBOUT),
  kickbackAssis: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [TABOURET],
    cles: repeter((part) => ({ ...ASSIS_PENCHE, bras: enKickback(part) }), ETENDRE),
  }),
  kickbackAssisUnBras: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 58,
        decor: [TABOURET],
        cles: repeter((part) => ({ ...ASSIS_PENCHE, bras: enKickback(part) }), ETENDRE),
      },
      MAIN_SUR_LE_GENOU,
    ),

  curlSac: () => ({
    azimut: 46,
    decor: SAC_A_DOS,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.07, EN_SUPINATION, SAC_DEVANT_SOI, 108),
  }),
  curlInclineBarre: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [bancVentral(VENTRAL, 48)],
    cles: tenirUneBarre(SUR_LE_VENTRE, 0.29, EN_SUPINATION, { bras: [0.04, -1, 0.02] }, 124),
  }),
  curlSerreBande: () => avecDecor(BRAS.curlSerre, ...bandeDesMainsAuxPieds(0.34)),
  curlInclineInterieur: () => ({
    porte: 'mains',
    azimut: 26,
    decor: BRAS.curlIncline.decor,
    cles: surChaquePose(BRAS.curlInterieur, (pose) => ({
      ...BRAS.curlIncline.cles[0].pose,
      bras: pose.bras,
    })).cles,
    pourLaStatue: selonLesCoudesAdosse(CURL_INTERIEUR, A_CINQUANTE_DU_SOL, AVEC_UNE_PAUSE_EN_HAUT),
  }),
  curlGobelet: () => ({
    porte: 'jointes',
    azimut: 46,
    cles: tenirUneBarre(
      DERRIERE_LA_BARRE,
      0.06,
      (part) => melangerLesAxes([0.3, 0, 1], [0, 1, -0.4], part),
      DEVANT_SOI,
      118,
    ),
  }),
  curlCouchePoulie: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: [0, 0.2, 1.5],
    cles: tenirUneBarre(
      AU_SOL_JAMBES_TENDUES,
      0.27,
      EN_SUPINATION,
      { bras: [0.06, 0.08, 1], vers: [0, 1, 0] },
      118,
    ),
  }),
  curlCoucheHaut: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: [0, 2.35, 0.15],
    decor: dessiner(PLAT),
    cles: tenirUneBarre(
      couche(),
      0.22,
      EN_SUPINATION,
      { bras: [-0.04, 1, 0.12], vers: [0, 0, -1] },
      116,
    ),
  }),
  curlBancHaut: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [COUCHE_HAUT],
    cles: tenirUneBarre(
      SUR_LE_BANC_HAUT,
      0.24,
      EN_SUPINATION,
      { bras: [0, -1, 0.34], vers: [0, 0, 1] },
      108,
    ),
  }),
  curlCouche: () => ({
    porte: 'mains',
    azimut: 58,
    decor: dessiner(PLAT),
    cles: repeter(
      (part) => ({
        ...couche(),
        bras: replier(
          [0.34, -0.42, 0.9],
          melanger(6, 130, part),
          [selon(part, 0.1, 0.9, 1), 0.1, selon(part, -0.4, 0, 0)],
          [0, 1, -0.1],
        ),
      }),
      FLECHIR,
    ),
  }),
  curlPupitreUnBras: () =>
    dUnSeulBras(auPupitre(EN_SUPINATION), {
      main: [0.24, 0.93, 0.3],
      coude: [1, -0.2, -0.4],
      paume: [-0.5, -0.4, 0.9],
    }),
  curlPupitreMarteau: () =>
    auPupitre((part) => melangerLesAxes([0, 0.7, 0.7], [0, 0.6, -0.8], part)),
  curlPupitreInverse: () => ({
    porte: 'mains',
    azimut: 60,
    disques: 0.13,
    decor: PUPITRE,
    cles: tenirUneBarre(AU_PUPITRE, 0.2, EN_PRONATION, { bras: SUR_LE_PUPITRE }, 108),
  }),
  curlPupitreZottman: () => zottmanAuPupitre(),
  curlDisque: () => ({
    azimut: 50,
    decor: DISQUE_A_DEUX_MAINS,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.17, EN_PRONATION, DEVANT_SOI, 108),
  }),
  curlConcentrationBarre: () => ({
    porte: 'mains',
    azimut: 40,
    disques: 0.13,
    coudesSurLaCuisse: ['G', 'D'],
    decor: [BANC_BAS],
    cles: tenirUneBarre(
      { ...COUDE_SUR_LA_CUISSE, flanc: 0, torsion: 0, regard: 0, oreille: 0 },
      0.13,
      EN_SUPINATION,
      { bras: [0.02, -1, 0.22] },
      106,
    ),
  }),
  curlConcentrationDebout: () => ({
    porte: 'mains',
    azimut: 30,
    cles: flechirLibre(
      PENCHE_BRAS_LIBRE,
      EN_SUPINATION,
      () => [0.06, -1, 0.04],
      MAIN_SUR_LE_GENOU_DEBOUT,
    ),
  }),
  curlSurDossier: () => ({
    porte: 'mains',
    azimut: 58,
    decor: [DERRIERE_LE_DOSSIER, { type: 'banc', de: [0, 0.4, 1.12], a: [0, 0.4, 0.74] }],
    cles: flechirLibre(DEBOUT_DERRIERE, EN_SUPINATION, () => [-0.18, -0.74, 0.7], {
      main: [0.17, 1.02, 0.28],
      coude: [1, -0.1, -0.3],
      paume: [-0.4, -0.5, 0.8],
    }),
  }),
  curlSuspenduDeCote: () => ({
    porte: 'mains',
    azimut: 8,
    ancre: ACCROCHE_DE_COTE,
    ancreUnique: true,
    cles: repeter(curlDeCote, FLECHIR),
  }),
  curlServiette: () => ({
    azimut: 58,
    decor: [TABOURET, ...serviettes],
    cles: [
      {
        duree: 1,
        pose: {
          ...assis({ dos: -2 }),
          jambe: UN_PIED_TENDU,
          jambeDroite: { pied: [0.17, 0, 0.36], ouverture: 8, genou: [0.2, 1, 0.5] },
          bras: { bras: [0.14, -1, 0.06], avant: [-0.22, 0.02, 1], prise: POUCES_EN_HAUT },
        },
      },
    ],
  }),
  curlLarge: () => ({
    porte: 'mains',
    azimut: 42,
    disques: PETITS_DISQUES,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.42, EN_SUPINATION, {}, 128),
  }),

  flexionPoignets: () => auxPoignets(enroulerLePoignet, { ancre: [0, 0.12, 1.35] }),
  extensionPoignets: () => auxPoignets(releverLePoignet),
  flexionPoignetUnBras: () =>
    dUnSeulBras(auxPoignets(enroulerLePoignet), AUTRE_AVANT_BRAS_AU_REPOS),
  extensionPoignetUnBras: () =>
    dUnSeulBras(auxPoignets(releverLePoignet), AUTRE_AVANT_BRAS_AU_REPOS),
  flexionPoignetsDosBarre: () => ({
    porte: 'mains',
    azimut: 128,
    disques: PETITS_DISQUES,
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        omoplates: 6,
        bras: { ...DERRIERE_LES_FESSIERS, auPoignet: true, poignet: melanger(-14, 58, part) },
      }),
      POIGNETS,
    ),
  }),
  flexionDesDoigts: () => ({
    porte: 'mains',
    azimut: 46,
    disques: PETITS_DISQUES,
    cles: repeter(
      (part) => ({
        ...DERRIERE_LA_BARRE,
        bras: {
          main: [0.26, 0.82, 0.17],
          coude: [0.4, 0, -1],
          auPoignet: true,
          prise: SUPINATION,
          poignet: melanger(-30, 46, part),
        },
      }),
      { ...POIGNETS, retour: 1.7 },
    ),
  }),
  excentriqueExtenseurs: () => freinerSeul(releverLePoignet, -1),
  excentriqueFlechisseurs: () => freinerSeul(enroulerLePoignet, -1),
  pronationSupination: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 34,
        cles: repeter(
          (part) => ({
            ...DEBOUT_GAINE,
            bras: { ...COUDE_AU_CORPS_A_90, prise: tournerLAvantBras(part) },
          }),
          {
            aller: 1.6,
            retour: 1.6,
            enHaut: 0.3,
            enBas: 0.3,
            effortAller: 'concentrique',
            effortRetour: 'concentrique',
          },
        ),
      },
      MAIN_LIBRE,
    ),
  pronationCouchee: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 24,
        decor: [BANC_VENTRAL_PLAT],
        cles: repeter(
          (part) => ({
            ...COUDE_SUR_LE_BANC_VENTRAL,
            bras: {
              bras: [1, 0.02, 0.05],
              avant: [0, -1, 0.02],
              coude: [0, 1, 0],
              pronation: melanger(15, 165, part),
            },
          }),
          POIGNETS,
        ),
      },
      TETE_SUR_LA_MAIN,
    ),
  supinationCouchee: () =>
    dUnSeulBras(
      {
        porte: 'mains',
        azimut: 20,
        decor: [{ type: 'banc', de: [-0.75, 0.4, 0], a: [0.95, 0.4, 0] }],
        cles: repeter(
          (part) => ({
            ...SUR_LE_COTE,
            bras: {
              bras: [0.05, -1, 0.02],
              avant: [0, 0, 1],
              coude: [0, 0, -1],
              avecLeBuste: true,
              prise: [selon(part, -1, 0, 1), selon(part, 0, 1, 0), 0],
            },
          }),
          POIGNETS,
        ),
      },
      {
        bras: [0.12, 1, 0.12],
        avant: [-0.5, 0.35, 0.9],
        avecLeBuste: true,
        paume: [-0.5, 0.4, 0.8],
      },
    ),
  pinceDeDisques: () => ({
    azimut: 42,
    decor: [disqueDansLaMain('mainG', 0.026), disqueDansLaMain('mainD', 0.026)],
    cles: [{ duree: 1, pose: { ...DEBOUT_GAINE, bras: BRAS_LE_LONG } }],
  }),
  serrageDeDisquesALaMain: () => ({
    azimut: 42,
    decor: [disqueDansLaMain('mainG'), disqueDansLaMain('mainD')],
    cles: repeter(
      (part) => ({ ...DEBOUT_GAINE, bras: { ...BRAS_LE_LONG, poignet: melanger(-6, 22, part) } }),
      { ...POIGNETS, aller: 0.7, enHaut: 0.8 },
    ),
  }),
  rouleauDePoignet: () => enroulerLaCorde(),
  rotationsDePoignets: () => tordreLaBarre(),
  ecarteBarresRoulantes: () => ({
    azimut: 28,
    decor: BARRES_ROULANTES,
    cles: repeter(ecarterLesBarres, {
      aller: 2.1,
      retour: 1.3,
      enHaut: 0.25,
      enBas: 0.3,
      effortAller: 'excentrique',
      effortRetour: 'concentrique',
    }),
  }),
});
