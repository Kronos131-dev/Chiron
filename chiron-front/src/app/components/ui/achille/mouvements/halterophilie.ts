import { differer } from '../differe';
import { Cle, Passage } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  Repetition,
  Sagittal,
  BARRE_SUR_LES_CLAVICULES,
  equilibrer,
  jalonner,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { PETITS_DISQUES } from './bancs';
import { surLeBuste } from './postures';
import { Souleve, CONVENTIONNEL, soulever } from './charnieres';
import {
  Appui,
  Jete,
  FENTE_DU_JETE,
  PIEDS_DE_RECEPTION,
  PIEDS_RASSEMBLES,
  jeter,
  rassembler,
} from './elan';
import {
  PRONATION,
  brasPendants,
  contreLesCuisses,
  coudeSous,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
  selonLesAxes,
} from './membres';

type Chemin = (part: number) => Pose;

export const PRISE_D_EPAULE = 0.34;
export const PRISE_D_ARRACHE = 0.52;
export const PRISE_DU_JETE = 0.38;
export const DERRIERE_LE_COU: Sagittal = [0.62, -0.02];

export const ARRACHE_DU_SOL: Souleve = {
  ...CONVENTIONNEL,
  tibia: [17, 12, 5, 3, 2, 1],
  cuisse: [89, 73, 55, 37, 19, 2],
  barre: [0.225, 0.36, 0.51, 0.645, 0.76],
  devant: [0.1, 0.098, 0.1, 0.122, 0.14, 0.14],
  ecart: PRISE_D_ARRACHE,
};
export const EPAULE_DU_SOL: Souleve = {
  ...CONVENTIONNEL,
  tibia: [18, 11, 4, 2, 2, 1],
  cuisse: [86, 67, 48, 32, 16, 2],
  ecart: PRISE_D_EPAULE,
};
export const MI_CUISSE = 0.72;

// WHY: les deux pieds quittent presque le sol, les hanches s'ouvrent d'un coup, les trapèzes suivent.
// Les bras ne tirent qu'après : tant que les hanches n'ont pas fini, ce sont des câbles.
export function tripleExtension(ecart: number, tirage: number): Chemin {
  const [tibia, cuisse] = ecart === PRISE_D_ARRACHE ? [9, 27] : [9, 25];
  return (part) => {
    const talon = melanger(0, 34, part ** 2);
    const appui: Appui = {
      ...surLesPieds({
        tibia: selon(part, tibia, 7, 3, 0),
        cuisse: selon(part, cuisse, 14, 3, 0),
        z: -0.02,
        talon,
      }),
      penche: selon(part, 20, 8, -3, -6),
      dos: selon(part, -4, -3, 0, 0),
      haussement: selon(part, 0, 0, 7, 17),
      tete: selon(part, -6, -3, 0, 4),
      omoplates: 4,
    };
    const contact = contreLesCuisses(appui, melanger(0.72, 0.9, part));
    const pendue = brasPendants(appui, ecart, Math.max(contact, melanger(0.13, 0.15, part)));
    const tiree: Triplet = [ecart, pendue[1] + tirage * Math.max(0, part - 0.6) * 2.5, pendue[2]];
    return {
      ...appui,
      bras: {
        main: tiree,
        coude: [melanger(0.4, 1, part), 0.5 * part, -1 + part],
        prise: PRONATION,
      },
    };
  };
}

// WHY: à la réception, les coudes passent devant et montent. La barre repose sur les deltoïdes, les
// doigts la retiennent seulement ; coudes bas, ce sont les poignets qui la porteraient.
const COUDES_DEVANT: Bras = {
  ...surLeBuste([0.3, 1.475, 0.085], [0.05, -0.5, 0.85], [-1, 0.2, 0]),
  auPoignet: true,
};
export const surLesEpaules = (appui: Appui): Pose => ({
  ...appui,
  bras: COUDES_DEVANT,
  epaulee: 1,
});
export const barreSurLesEpaules = (appui: Appui): Triplet => [
  PRISE_DU_JETE,
  ...surLeThorax(appui, BARRE_SUR_LES_CLAVICULES),
];
const BRAS_EN_ATTENTE: Bras = { bras: [0, -1, 0], avant: [0, -1, 0] };

export const enSquatAvant = (cuisse: number): Pose => {
  const part = Math.min(1, cuisse / 100);
  const flexion = surLesPieds({
    ...PIEDS_DE_RECEPTION,
    tibia: 38 * Math.sin((part * Math.PI) / 2) + 2,
    cuisse,
  });
  const pose = equilibrer(
    { ...flexion, dos: -5, bras: BRAS_EN_ATTENTE },
    BARRE_SUR_LES_CLAVICULES,
    0.04,
  );
  return surLesEpaules({ ...pose, haussement: 4, tete: -(pose.penche ?? 0) * 0.45 });
};

export const barreAuDessusDeLaTete = (appui: Appui, ecart: number): Bras => {
  const [, devant] = surLeThorax(appui, DERRIERE_LE_COU);
  const epaule = lEpaule(appui, 1);
  return {
    main: [ecart, hauteurBrasTendus(epaule, ecart, devant), devant],
    coude: [1, 0, -0.3],
    prise: PRONATION,
  };
};

export const enSquatBrasTendus = (cuisse: number, ecart = PRISE_D_ARRACHE): Pose => {
  const part = Math.min(1, cuisse / 100);
  const flexion = surLesPieds({
    ...PIEDS_DE_RECEPTION,
    tibia: 36 * Math.sin((part * Math.PI) / 2) + 2,
    cuisse,
  });
  const pose = equilibrer({ ...flexion, dos: -5, bras: BRAS_EN_ATTENTE }, DERRIERE_LE_COU, 0.035);
  const appui = { ...pose, haussement: 6, omoplates: 6, tete: -(pose.penche ?? 0) * 0.4 };
  return { ...appui, bras: barreAuDessusDeLaTete(appui, ecart) };
};

// WHY: sous l'épaulé, les coudes finissent de monter, puis tournent autour de la barre par le bas et
// ressortent devant. À l'arraché ils passent sous elle, l'avant-bras bascule et la pousse au zénith.
const COUDES_SOUS_LA_BARRE: Triplet[] = [
  [1, 0.6, -0.1],
  [1, -0.15, -0.2],
  [0.8, -0.8, 0.1],
  [0.35, -0.8, 0.6],
];
const COUDES_VERS_LE_ZENITH: Triplet[] = [
  [1, 0.6, -0.1],
  [1, 0.05, 0.2],
  [1, -0.45, 0.25],
  [1, -0.3, -0.1],
];
const PASSAGES_SOUS_LA_BARRE = [0.18, 0.38, 0.58, 0.78];

const mainSousLaBarre = (arrivee: Pose, detour: Triplet, part: number): Triplet => {
  const fin: Triplet = arrivee.epaulee
    ? [detour[0], ...surLeThorax(arrivee, BARRE_SUR_LES_CLAVICULES)]
    : arrivee.bras.main!;
  return melangerLesAxes(detour, fin, Math.max(0, (part - 0.3) / 0.7) ** 1.5);
};

export const enTransition = (de: Pose, a: Pose, detour: Triplet): Passage[] => {
  const coudes = a.epaulee ? COUDES_SOUS_LA_BARRE : COUDES_VERS_LE_ZENITH;
  return PASSAGES_SOUS_LA_BARRE.map((part, rang) => ({
    part,
    pose: {
      ...a,
      bassin: melangerLesAxes(de.bassin, a.bassin, part),
      penche: melanger(de.penche ?? 0, a.penche ?? 0, part),
      dos: melanger(de.dos ?? 0, a.dos ?? 0, part),
      haussement: melanger(de.haussement ?? 0, a.haussement ?? 0, part),
      epaulee: 0,
      bras: {
        main: mainSousLaBarre(a, detour, part),
        coude: coudes[rang],
        prise: PRONATION,
      },
      jambe: { ...a.jambe, talon: melanger(20, 0, part) },
    },
  }));
};

export const suite = (chemin: Chemin, reste: Omit<Cle, 'pose'>, paliers = 5): Cle => ({
  ...reste,
  par: jalonner(chemin, paliers),
  pose: chemin(1),
});

// WHY: la barre redescend devant soi, coudes d'abord, jusqu'aux cuisses, puis par le même chemin qu'à
// l'aller. Fondre l'épaulé dans la position de départ la ferait passer dans le ventre.
export function redescendre(
  chemin: Chemin,
  ecart: number,
  jusqua: number,
  cle: Omit<Cle, 'pose'>,
): Cle {
  const debout = chemin(1);
  const devantSoi = (haut: number): Pose => ({
    ...debout,
    bras: { main: [ecart, haut, 0.235], coude: [1, 0, -0.4], prise: PRONATION },
  });
  const auxCuisses = jusqua > 0 ? 0.6 : 0.42;
  const enBas = Array.from({ length: 6 }, (_, rang) => rang / 6).map((part) => ({
    part: melanger(auxCuisses, 1, part),
    pose: chemin(melanger(1, jusqua, part)),
  }));
  return {
    ...cle,
    par: [
      { part: auxCuisses * 0.35, pose: devantSoi(ecart === PRISE_D_ARRACHE ? 1.56 : 1.28) },
      { part: auxCuisses * 0.68, pose: devantSoi(1.05) },
      ...enBas,
    ],
    pose: chemin(jusqua),
  };
}

// WHY: la barre quitte le sol lentement, passe le genou, puis tout s'accélère. Les trois temps du
// tirage forment une seule étape à l'écran : on ne les sépare pas en vrai.
export function tirerDuSol(souleve: Souleve): Cle[] {
  const chemin = soulever(souleve);
  const jusquAMiCuisse = (part: number) => chemin(part * MI_CUISSE);
  const ecart = souleve.ecart ?? PRISE_D_EPAULE;
  const extension = tripleExtension(ecart, ecart === PRISE_D_ARRACHE ? 0.1 : 0.06);
  return [
    redescendre(chemin, ecart, 0, { duree: 2, pause: 0.6, effort: 'passage' }),
    suite(jusquAMiCuisse, { duree: 0.95, effort: 'concentrique' }),
    suite(extension, { duree: 0.42, effort: 'explosif', suite: true }, 3),
  ];
}

const DEPUIS_LES_GENOUX = 0.42;
export function tirerDesHanches(souleve: Souleve): Cle[] {
  const chemin = soulever(souleve);
  const ecart = souleve.ecart ?? PRISE_D_EPAULE;
  const extension = tripleExtension(ecart, ecart === PRISE_D_ARRACHE ? 0.1 : 0.06);
  const versLeHaut = (part: number) => chemin(melanger(DEPUIS_LES_GENOUX, MI_CUISSE, part));
  return [
    redescendre(chemin, ecart, DEPUIS_LES_GENOUX, {
      duree: 1.6,
      pause: 0.3,
      effort: 'excentrique',
    }),
    suite(versLeHaut, { duree: 0.4, effort: 'concentrique' }, 3),
    suite(extension, { duree: 0.36, effort: 'explosif', suite: true }, 3),
  ];
}

export const passerSous = (
  extension: Pose,
  reception: Pose,
  devant: Triplet,
  duree: number,
): Cle => ({
  duree,
  pause: 0.18,
  effort: 'explosif',
  par: enTransition(extension, reception, devant),
  pose: reception,
});

export const AU_CONTACT_DU_BUSTE: Triplet = [PRISE_D_EPAULE, 1.2, 0.2];
export const DEVANT_LE_VISAGE: Triplet = [PRISE_D_ARRACHE, 1.5, 0.21];
const BAS_DE_LA_RECEPTION = 98;

export const receptionner = (tirage: Cle[], profondeur = BAS_DE_LA_RECEPTION): Cle[] => [
  ...tirage,
  passerSous(tirage.at(-1)!.pose, enSquatAvant(profondeur), AU_CONTACT_DU_BUSTE, 0.42),
  suite((part) => enSquatAvant(melanger(profondeur, 3, part)), {
    duree: 1.1,
    pause: 0.5,
    effort: 'concentrique',
  }),
];

export const receptionnerBrasTendus = (tirage: Cle[], profondeur = BAS_DE_LA_RECEPTION): Cle[] => [
  ...tirage,
  passerSous(tirage.at(-1)!.pose, enSquatBrasTendus(profondeur), DEVANT_LE_VISAGE, 0.46),
  suite((part) => enSquatBrasTendus(melanger(profondeur, 3, part)), {
    duree: 1.1,
    pause: 0.6,
    effort: 'concentrique',
  }),
];

const reposer = (chemin: Chemin, duree: number): Cle =>
  suite((part) => chemin(1 - part), { duree, pause: 0.5, effort: 'excentrique' });

export const tenueDuJete = (appui: Appui): Pose => {
  const pose = { ...appui, haussement: 8, omoplates: 4 };
  return { ...pose, bras: barreAuDessusDeLaTete(pose, PRISE_DU_JETE) };
};

export const pousserAuDessus = (depart: Pose, arrivee: Pose): Passage[] =>
  [0.25, 0.5, 0.75].map((part) => {
    const de = surLeThorax(depart, BARRE_SUR_LES_CLAVICULES);
    const a = arrivee.bras.main!;
    const main: Triplet = [
      PRISE_DU_JETE,
      melanger(de[0], a[1], part),
      selon(part, de[1], de[1] + 0.12, de[1] + 0.11, a[2]),
    ];
    const pose = {
      ...arrivee,
      bassin: melangerLesAxes(depart.bassin, arrivee.bassin, part),
      tete: -18 * Math.sin(Math.PI * part),
    };
    return {
      part,
      pose: {
        ...pose,
        bras: { main, coude: coudeSous(main, lEpaule(pose), [0, 1, 0.1]), prise: PRONATION },
      },
    };
  });

const JETER_LA_BARRE = {
  enBas: (appui: Appui) => surLesEpaules({ haussement: 4, ...appui }),
  enHaut: tenueDuJete,
  charge: barreSurLesEpaules,
};
export const jeterLaBarre = (reception: Appui, reste: Partial<Jete> = {}): Cle[] =>
  jeter({ ...JETER_LA_BARRE, reception, ...reste });

export const barreAuxEpaules = enSquatAvant(3);

// WHY: la barre redescend comme elle est montée, devant le visage, et les genoux amortissent l'arrivée
// sur les épaules.
export const ramenerAuxEpaules = (debout = PIEDS_RASSEMBLES): Cle => ({
  duree: 1.4,
  pause: 0.5,
  effort: 'passage',
  par: pousserAuDessus(barreAuxEpaules, tenueDuJete(debout))
    .map(({ part, pose }) => ({ part: 1 - part, pose }))
    .reverse(),
  pose: barreAuxEpaules,
});

const enThruster = (part: number): Pose => enSquatAvant(melanger(100, 3, Math.min(1, part / 0.72)));
const DEBUT_DE_LA_POUSSEE = 0.6;
const thruster = (part: number): Pose => {
  const jambes = enThruster(part);
  if (part <= DEBUT_DE_LA_POUSSEE) return jambes;
  const pousse = (part - DEBUT_DE_LA_POUSSEE) / (1 - DEBUT_DE_LA_POUSSEE);
  const appui = {
    ...jambes,
    epaulee: Math.max(0, 1 - 4 * pousse),
    haussement: 8 * pousse,
    tete: melanger(-8, 0, pousse),
  };
  const [haut, devant] = surLeThorax(appui, BARRE_SUR_LES_CLAVICULES);
  const { main: sommet } = barreAuDessusDeLaTete(appui, PRISE_DU_JETE);
  const main: Triplet = [
    PRISE_DU_JETE,
    melanger(haut, sommet![1], pousse),
    selon(pousse, devant, devant + 0.03, sommet![2]),
  ];
  return {
    ...appui,
    bras: { main, coude: coudeSous(main, lEpaule(appui), [0, 1, 0.1]), prise: PRONATION },
  };
};

const TEMPO_DU_THRUSTER: Repetition = {
  aller: 1.15,
  retour: 1.6,
  enBas: 0.1,
  enHaut: 0.35,
  paliers: 9,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};

export const EN_RECEPTION_HAUTE = 48;

export const HALTEROPHILIE = differer({
  epaule: () => ({ porte: 'mains', azimut: 56, cles: receptionner(tirerDuSol(EPAULE_DU_SOL)) }),
  epaulePuissance: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDuSol(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
  }),
  epauleDesHanches: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDesHanches(EPAULE_DU_SOL)),
  }),
  epaulePuissanceDesHanches: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDesHanches(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
  }),
  tirageDEpaule: () => ({
    porte: 'mains',
    azimut: 56,
    cles: [...tirerDuSol(EPAULE_DU_SOL), reposer(soulever(EPAULE_DU_SOL), 1.3)].slice(1),
  }),
  epauleJete: () => ({
    porte: 'mains',
    azimut: 56,
    cles: [
      ...receptionner(tirerDuSol(EPAULE_DU_SOL)),
      ...jeterLaBarre(FENTE_DU_JETE),
      rassembler(FENTE_DU_JETE, tenueDuJete),
    ],
  }),
  epauleDeveloppeBarre: () => ({
    porte: 'mains',
    azimut: 56,
    disques: PETITS_DISQUES,
    cles: [
      ...receptionner(tirerDuSol(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
      ...jeterLaBarre(PIEDS_RASSEMBLES),
    ],
  }),
  jeteFendu: () => ({
    porte: 'mains',
    azimut: 60,
    cles: [
      ramenerAuxEpaules(),
      ...jeterLaBarre(FENTE_DU_JETE),
      rassembler(FENTE_DU_JETE, tenueDuJete),
    ],
  }),
  arrache: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDuSol(ARRACHE_DU_SOL)),
  }),
  arrachePuissance: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDuSol(ARRACHE_DU_SOL), EN_RECEPTION_HAUTE),
  }),
  arracheDesHanches: () => ({
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDesHanches(ARRACHE_DU_SOL)),
  }),
  tirageDArrache: () => ({
    porte: 'mains',
    azimut: 56,
    cles: [...tirerDuSol(ARRACHE_DU_SOL), reposer(soulever(ARRACHE_DU_SOL), 1.3)].slice(1),
  }),
  thruster: () => ({ porte: 'mains', azimut: 56, cles: repeter(thruster, TEMPO_DU_THRUSTER) }),
});
