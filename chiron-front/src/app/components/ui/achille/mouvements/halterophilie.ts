import { Cle, Geste, Passage } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BARRE_SUR_LES_CLAVICULES,
  Repetition,
  Sagittal,
  equilibrer,
  jalonner,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { CONVENTIONNEL, Souleve, soulever } from './charnieres';
import { PETITS_DISQUES } from './bancs';
import {
  PRONATION,
  brasPendants,
  contreLesCuisses,
  coudeSous,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
  pencherAvec,
} from './membres';

type Appui = Omit<Pose, 'bras'>;
type Chemin = (part: number) => Pose;

const PRISE_D_EPAULE = 0.3;
const PRISE_D_ARRACHE = 0.52;
const PRISE_DU_JETE = PRISE_D_EPAULE;
const SUR_LES_DELTOIDES: Sagittal = [0.222, 0.138];
const COUDES_HAUTS: Triplet = [0.35, -0.4, 1];
const DERRIERE_LE_COU: Sagittal = [0.62, -0.02];

const ARRACHE_DU_SOL: Souleve = {
  ...CONVENTIONNEL,
  tibia: [17, 12, 5, 3, 2, 1],
  cuisse: [89, 73, 55, 37, 19, 2],
  barre: [0.225, 0.36, 0.51, 0.645, 0.76],
  devant: [0.1, 0.098, 0.1, 0.122, 0.14, 0.14],
  ecart: PRISE_D_ARRACHE,
};
const EPAULE_DU_SOL: Souleve = {
  ...CONVENTIONNEL,
  tibia: [18, 11, 4, 2, 2, 1],
  cuisse: [86, 67, 48, 32, 16, 2],
  ecart: PRISE_D_EPAULE,
};
const MI_CUISSE = 0.72;

// WHY: les deux pieds quittent presque le sol, les hanches s'ouvrent d'un coup, les trapèzes suivent.
// Les bras ne tirent qu'après : tant que les hanches n'ont pas fini, ce sont des câbles.
function tripleExtension(ecart: number, tirage: number): Chemin {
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

const PIEDS_DE_RECEPTION = { ecart: 0.19, ouverture: 20 };

export const surLesEpaules = (appui: Appui): Pose => ({
  ...appui,
  bras: {
    main: [PRISE_D_EPAULE, ...surLeThorax(appui, SUR_LES_DELTOIDES)],
    coude: pencherAvec(COUDES_HAUTS, (appui.penche ?? 0) + (appui.dos ?? 0)),
    prise: PRONATION,
  },
});
const BRAS_EN_ATTENTE: Bras = { bras: [0, -1, 0], avant: [0, -1, 0] };

const enSquatAvant = (cuisse: number): Pose => {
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

const barreAuDessusDeLaTete = (appui: Appui, ecart: number): Bras => {
  const [, devant] = surLeThorax(appui, DERRIERE_LE_COU);
  const epaule = lEpaule(appui, 1);
  return {
    main: [ecart, hauteurBrasTendus(epaule, ecart, devant), devant],
    coude: [1, 0, -0.3],
    prise: PRONATION,
  };
};

const enSquatBrasTendus = (cuisse: number): Pose => {
  const part = Math.min(1, cuisse / 100);
  const flexion = surLesPieds({
    ...PIEDS_DE_RECEPTION,
    tibia: 36 * Math.sin((part * Math.PI) / 2) + 2,
    cuisse,
  });
  const pose = equilibrer({ ...flexion, dos: -5, bras: BRAS_EN_ATTENTE }, DERRIERE_LE_COU, 0.035);
  const appui = { ...pose, haussement: 6, omoplates: 6, tete: -(pose.penche ?? 0) * 0.4 };
  return { ...appui, bras: barreAuDessusDeLaTete(appui, PRISE_D_ARRACHE) };
};

const enTransition = (de: Pose, a: Pose, detour: Triplet): Passage[] =>
  [0.3, 0.6].map((part) => ({
    part,
    pose: {
      ...a,
      bassin: melangerLesAxes(de.bassin, a.bassin, part),
      penche: melanger(de.penche ?? 0, a.penche ?? 0, part),
      dos: melanger(de.dos ?? 0, a.dos ?? 0, part),
      haussement: melanger(de.haussement ?? 0, a.haussement ?? 0, part),
      bras: {
        main: detour.map((axe, rang) => axe + (rang === 1 ? 0.05 * (0.6 - part) : 0)) as Triplet,
        coude: melangerLesAxes([1, 0.6, 0], [0.4, -0.3, 1], part),
        prise: PRONATION,
      },
      jambe: { ...a.jambe, talon: melanger(20, 0, part) },
    },
  }));

const suite = (chemin: Chemin, reste: Omit<Cle, 'pose'>, paliers = 5): Cle => ({
  ...reste,
  par: jalonner(chemin, paliers),
  pose: chemin(1),
});

// WHY: la barre redescend devant soi, coudes d'abord, jusqu'aux cuisses, puis par le même chemin qu'à
// l'aller. Fondre l'épaulé dans la position de départ la ferait passer dans le ventre.
function redescendre(chemin: Chemin, ecart: number, jusqua: number, cle: Omit<Cle, 'pose'>): Cle {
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
function tirerDuSol(souleve: Souleve): Cle[] {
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
function tirerDesHanches(souleve: Souleve): Cle[] {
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

const passerSous = (extension: Pose, reception: Pose, devant: Triplet, duree: number): Cle => ({
  duree,
  pause: 0.18,
  effort: 'explosif',
  par: enTransition(extension, reception, devant),
  pose: reception,
});

const AU_CONTACT_DU_BUSTE: Triplet = [PRISE_D_EPAULE, 1.2, 0.2];
const DEVANT_LE_VISAGE: Triplet = [PRISE_D_ARRACHE, 1.5, 0.21];
const BAS_DE_LA_RECEPTION = 98;

const receptionner = (tirage: Cle[], profondeur = BAS_DE_LA_RECEPTION): Cle[] => [
  ...tirage,
  passerSous(tirage.at(-1)!.pose, enSquatAvant(profondeur), AU_CONTACT_DU_BUSTE, 0.42),
  suite((part) => enSquatAvant(melanger(profondeur, 3, part)), {
    duree: 1.1,
    pause: 0.5,
    effort: 'concentrique',
  }),
];

const receptionnerBrasTendus = (tirage: Cle[], profondeur = BAS_DE_LA_RECEPTION): Cle[] => [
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

const tenueDuJete = (appui: Appui): Pose => {
  const pose = { ...appui, haussement: 8, omoplates: 4 };
  return { ...pose, bras: barreAuDessusDeLaTete(pose, PRISE_DU_JETE) };
};

const appel = (part: number): Pose => {
  const flexion = surLesPieds({
    ...PIEDS_DE_RECEPTION,
    tibia: 24 * part + 2,
    cuisse: 34 * part + 2,
  });
  return surLesEpaules({ ...flexion, penche: 0, dos: -3, haussement: 4 });
};

const PIED_ARRIERE_DU_JETE: Jambe = {
  pied: [0.14, 0, -0.5],
  talon: 46,
  genou: [0.05, -0.25, 1],
};
const FENTE_DU_JETE: Appui = {
  bassin: [0, 0.715, -0.07],
  penche: 0,
  tete: 0,
  jambe: { pied: [0.14, 0, 0.33], ouverture: 4, genou: [0.08, 0, 1] },
  jambeDroite: PIED_ARRIERE_DU_JETE,
};
const PIEDS_RASSEMBLES: Appui = {
  ...surLesPieds({ ...PIEDS_DE_RECEPTION, tibia: 1, cuisse: 2 }),
  penche: 0,
};

const pousserAuDessus = (depart: Pose, arrivee: Pose): Passage[] =>
  [0.25, 0.5, 0.75].map((part) => {
    const de = surLeThorax(depart, BARRE_SUR_LES_CLAVICULES);
    const a = arrivee.bras.main!;
    const main: Triplet = [
      PRISE_DU_JETE,
      melanger(de[0], a[1], part),
      selon(part, de[1], de[1] + 0.095, de[1] + 0.07, a[2]),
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

const jeter = (arrivee: Appui): Cle[] => {
  const verrouille = tenueDuJete(arrivee);
  return [
    suite(appel, { duree: 0.45, effort: 'excentrique' }, 2),
    {
      duree: 0.42,
      pause: 0.45,
      effort: 'explosif',
      suite: true,
      par: pousserAuDessus(appel(1), verrouille),
      pose: verrouille,
    },
  ];
};

const barreAuxEpaules = enSquatAvant(3);

const enThruster = (part: number): Pose => enSquatAvant(melanger(100, 3, Math.min(1, part / 0.72)));
const DEBUT_DE_LA_POUSSEE = 0.6;
const thruster = (part: number): Pose => {
  const jambes = enThruster(part);
  if (part <= DEBUT_DE_LA_POUSSEE) return jambes;
  const pousse = (part - DEBUT_DE_LA_POUSSEE) / (1 - DEBUT_DE_LA_POUSSEE);
  const appui = { ...jambes, haussement: 8 * pousse, tete: melanger(-8, 0, pousse) };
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

const EN_RECEPTION_HAUTE = 48;

export const HALTEROPHILIE = {
  epaule: { porte: 'mains', azimut: 56, cles: receptionner(tirerDuSol(EPAULE_DU_SOL)) },
  epaulePuissance: {
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDuSol(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
  },
  epauleDesHanches: {
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDesHanches(EPAULE_DU_SOL)),
  },
  epaulePuissanceDesHanches: {
    porte: 'mains',
    azimut: 56,
    cles: receptionner(tirerDesHanches(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
  },
  tirageDEpaule: {
    porte: 'mains',
    azimut: 56,
    cles: [...tirerDuSol(EPAULE_DU_SOL), reposer(soulever(EPAULE_DU_SOL), 1.3)].slice(1),
  },
  epauleJete: {
    porte: 'mains',
    azimut: 56,
    cles: [...receptionner(tirerDuSol(EPAULE_DU_SOL)), ...jeter(FENTE_DU_JETE)],
  },
  epauleDeveloppeBarre: {
    porte: 'mains',
    azimut: 56,
    disques: PETITS_DISQUES,
    cles: [
      ...receptionner(tirerDuSol(EPAULE_DU_SOL), EN_RECEPTION_HAUTE),
      ...jeter(PIEDS_RASSEMBLES),
    ],
  },
  jeteFendu: {
    porte: 'mains',
    azimut: 60,
    cles: [
      {
        duree: 1.4,
        pause: 0.5,
        effort: 'passage',
        par: pousserAuDessus(barreAuxEpaules, tenueDuJete(PIEDS_RASSEMBLES))
          .map(({ part, pose }) => ({ part: 1 - part, pose }))
          .reverse(),
        pose: barreAuxEpaules,
      },
      ...jeter(FENTE_DU_JETE),
      {
        duree: 0.9,
        pause: 0.5,
        effort: 'passage',
        pose: tenueDuJete(PIEDS_RASSEMBLES),
      },
    ],
  },
  arrache: {
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDuSol(ARRACHE_DU_SOL)),
  },
  arrachePuissance: {
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDuSol(ARRACHE_DU_SOL), EN_RECEPTION_HAUTE),
  },
  arracheDesHanches: {
    porte: 'mains',
    azimut: 56,
    cles: receptionnerBrasTendus(tirerDesHanches(ARRACHE_DU_SOL)),
  },
  tirageDArrache: {
    porte: 'mains',
    azimut: 56,
    cles: [...tirerDuSol(ARRACHE_DU_SOL), reposer(soulever(ARRACHE_DU_SOL), 1.3)].slice(1),
  },
  thruster: { porte: 'mains', azimut: 56, cles: repeter(thruster, TEMPO_DU_THRUSTER) },
} satisfies Record<string, Geste>;
