import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  Repetition,
  jalonner,
  melanger,
  repeter,
  resoudre,
  selon,
  surLesPieds,
  EN_DEGRES,
} from './appuis';
import { AU_SOL, installer } from './bancs';
import {
  BARRE_FIXE,
  BRAS_JUSQU_A_LA_PAUME,
  POUCES_EN_HAUT,
  PRONATION,
  enArc,
  lEpaule,
  melangerLesAxes,
  pendreA,
} from './membres';
import { JAMBE_VERROUILLEE, debout, surLeBuste, surLesOrteils } from './postures';
import { EN_APPUI_BRAS_TENDUS, POITRINE_AU_SOL } from './poussee';

type Appui = Omit<Pose, 'bras'>;

const FEMUR = 0.4137;
const BRAS_SEUL = 0.254;
const AVANT_BRAS = 0.3375;

export const MAINS_AUX_TEMPES = surLeBuste([0.15, 1.62, 0.09], [1, 0.1, -0.1], [0, 1, 0]);
export const GENOUX_PLIES: Jambe = { pied: [0.13, 0, 0.45], genou: [0.1, 1, 0.3] };
const LENTEMENT: Repetition = { aller: 1.2, retour: 1.8, enHaut: 0.35, enBas: 0.2 };

export const MAINS_LE_LONG_DU_CORPS: Bras = {
  main: [0.3, 0.05, -0.05],
  coude: [1, 0, 0],
  paume: [0, 0, 1],
};
export const DOS_PLAQUE = installer(AU_SOL, { pont: 2, omoplates: 0 });

// WHY: allongé, le bas du dos ne quitte jamais le sol. C'est la règle de presque tous les exercices
// d'abdominaux ; le bassin est donc posé une fois pour toutes, seul le reste bouge.
export const auSol = (reste: Partial<Pose> = {}): Pose => ({
  ...DOS_PLAQUE,
  haussement: 0,
  bras: MAINS_LE_LONG_DU_CORPS,
  jambe: GENOUX_PLIES,
  ...reste,
});

// WHY: la colonne s'enroule d'abord, vertèbre après vertèbre, et le bassin ne bascule qu'ensuite. Un
// buste qui se relève d'un bloc, c'est le psoas qui tire.
export const enroule = (part: number, buste: number, dos: number): Partial<Pose> => ({
  penche: melanger(DOS_PLAQUE.penche!, buste, Math.max(0, (part - 0.25) / 0.75)),
  dos: melanger(DOS_PLAQUE.dos!, dos, Math.min(1, part * 1.6)),
  tete: melanger(DOS_PLAQUE.tete!, 8, Math.min(1, part * 3)),
});

const HAUTEUR_DU_GENOU = 0.062;
const PIED_ALLONGE: Triplet = [0, -0.28, -1];
export const aGenoux = (cuisse: number): Appui => {
  const angle = cuisse / EN_DEGRES;
  const [haut, devant] = [Math.cos(angle), Math.sin(angle)];
  return {
    bassin: [0, HAUTEUR_DU_GENOU + FEMUR * haut + 0.0044, FEMUR * devant],
    jambe: {
      cuisse: [0.05, -haut, -devant],
      tibia: [0, 0.03, -1],
      genou: [0, 0, 1],
      pointe: PIED_ALLONGE,
    },
  };
};

// WHY: les bras restent tendus, donc la hauteur de l'épaule suffit à dire où est la roue. Plus le
// corps s'ouvre, plus elle file ; les hanches avancent avec les épaules, jamais derrière elles.
export const rouler =
  (ecart: number, essieu: number) =>
  (part: number): Pose => {
    const appui: Appui = {
      ...aGenoux(selon(part, 2, 24, 44, 57)),
      penche: selon(part, essieu > 0.15 ? 56 : 62, 71, 77, 80),
      dos: selon(part, 20, 12, 7, 5),
      tete: selon(part, -16, -14, -12, -10),
    };
    const epaule = lEpaule(appui, selon(part, -0.1, 0.35, 0.7, 0.9));
    const chute = epaule[1] - essieu;
    const portee = 0.588 ** 2 - (ecart - epaule[0]) ** 2 - chute ** 2;
    return {
      ...appui,
      bras: {
        main: [ecart, essieu, epaule[2] + Math.sqrt(Math.max(0, portee))],
        coude: [1, 0.2, 0],
        prise: PRONATION,
      },
    };
  };
export const ROULER: Repetition = {
  aller: 2,
  retour: 1.6,
  enHaut: 0.25,
  enBas: 0.35,
  effortAller: 'excentrique',
  effortRetour: 'concentrique',
};

const COUDE_AU_SOL = 0.045;
const { cheville: CHEVILLE_EN_PLANCHE, jambe: JAMBE_EN_PLANCHE } = surLesOrteils(-1.058);

// WHY: coudes et orteils sont cloués au sol. Quand l'épaule recule, la seule façon de garder le dos
// et les jambes droits est de monter les hanches : leur hauteur se calcule, elle ne se choisit pas.
export function surLesCoudes(recul: number): Pose {
  const angle = recul / EN_DEGRES;
  const coude: Triplet = [0.26, COUDE_AU_SOL, 0.36];
  const epaule = {
    y: coude[1] + BRAS_SEUL * Math.cos(angle),
    z: coude[2] - BRAS_SEUL * Math.sin(angle),
  };
  const buste = (pente: number) => {
    const bassin: Triplet = [
      0,
      CHEVILLE_EN_PLANCHE.y + JAMBE_VERROUILLEE * Math.sin(pente),
      CHEVILLE_EN_PLANCHE.z + JAMBE_VERROUILLEE * Math.cos(pente),
    ];
    const epauleA = (penche: number) =>
      lEpaule({ bassin, penche, omoplates: -6 }, -Math.cos(angle + penche / EN_DEGRES));
    const penche = resoudre((degres) => epauleA(degres)[1] - epaule.y, 60, 150);
    return { bassin, penche, epauleZ: epauleA(penche)[2] };
  };
  const pente = resoudre((essai) => buste(essai).epauleZ - epaule.z, 0, 1.3);
  const { bassin, penche } = buste(pente);
  return {
    bassin,
    penche,
    omoplates: -6,
    tete: -10 - recul * 0.3,
    bras: {
      main: [0.19, COUDE_AU_SOL + 0.01, coude[2] + AVANT_BRAS - 0.01],
      coude: [0.3, 0.1, -1],
      prise: POUCES_EN_HAUT,
    },
    jambe: JAMBE_EN_PLANCHE,
  };
}
export const PLANCHE_SUR_LES_COUDES = surLesCoudes(0);

const enQuadrupedie = (() => {
  const appui = { ...aGenoux(0), dos: -2, tete: -18, omoplates: -6 };
  const penche = resoudre(
    (degres) => lEpaule({ ...appui, penche: degres })[1] - 0.045 - BRAS_JUSQU_A_LA_PAUME,
    60,
    100,
  );
  return { ...appui, penche };
})();
const MAIN_SOUS_L_EPAULE: Bras = {
  main: [0.24, 0.045, lEpaule(enQuadrupedie)[2]],
  coude: [0.7, 0, -1],
  paume: [0, 0, 1],
};
const QUATRE_APPUIS: Pose = { ...enQuadrupedie, bras: MAIN_SOUS_L_EPAULE };

const croiser = (cote: 1 | -1, gauche: Partial<Pose>, reste: Pose): Pose => ({
  ...reste,
  ...(cote > 0
    ? gauche
    : {
        bras: gauche.brasDroit ?? reste.bras,
        brasDroit: gauche.bras ?? reste.bras,
        jambe: gauche.jambeDroite ?? reste.jambe,
        jambeDroite: gauche.jambe ?? reste.jambe,
      }),
});

interface Alternance {
  neutre: Pose;
  chemin: (part: number) => Partial<Pose>;
  aller: number;
  retour: number;
  tenue: number;
  repos?: number;
  effort?: Cle['effort'];
}

// WHY: entre deux côtés, le corps repasse par sa position neutre. Fondre un côté dans l'autre
// ferait décoller les quatre appuis en même temps.
export const alterner = ({
  neutre,
  chemin,
  aller,
  retour,
  tenue,
  repos = 0.15,
  effort = 'concentrique',
}: Alternance): Cle[] =>
  ([1, -1] as const).flatMap<Cle>((cote) => {
    const pose = (part: number) => croiser(cote, chemin(part), neutre);
    const inverse = (part: number) => croiser(-cote as 1 | -1, chemin(1 - part), neutre);
    return [
      {
        duree: retour,
        pause: repos,
        effort: 'excentrique',
        par: jalonner(inverse, 3),
        pose: croiser(
          cote,
          { ...neutre, brasDroit: neutre.bras, jambeDroite: neutre.jambe },
          neutre,
        ),
      },
      { duree: aller, pause: tenue, effort, par: jalonner(pose, 3), pose: pose(1) },
    ];
  });

const tendreBrasEtJambe = (part: number): Partial<Pose> => {
  const bras: Bras = {
    bras: [0.05, selon(part, -1, -0.75, 0.1), selon(part, 0, 0.6, 1)],
    avant: [0, selon(part, -1, -0.35, 0.1), selon(part, 0.04, 1, 1)],
    paume: [0, 0, 1],
  };
  const jambe: Jambe = {
    cuisse: [0.03, selon(part, -1, -0.6, 0.04), selon(part, 0, -0.75, -1)],
    tibia: [0, selon(part, 0.03, 0.02, 0.02), -1],
    genou: [0, selon(part, 0, -0.6, -1), selon(part, 1, 0.4, 0)],
    pointe: [0, selon(part, -0.28, -0.6, -0.9), -1],
  };
  return { bras, jambeDroite: jambe, brasDroit: MAIN_SOUS_L_EPAULE, jambe: QUATRE_APPUIS.jambe };
};

const GENOU_AU_DESSUS_DE_LA_HANCHE: Jambe = { cuisse: [0.05, 1, 0.03], tibia: [0, 0.03, 1] };
const BRAS_VERTICAUX: Bras = { bras: [0, 1, 0], avant: [0, 1, 0], paume: [0, 1, 0] };
const SUR_LE_DOS = auSol({ bras: BRAS_VERTICAUX, jambe: GENOU_AU_DESSUS_DE_LA_HANCHE });

const abaisserBrasEtJambe = (part: number): Partial<Pose> => ({
  brasDroit: {
    bras: [0.04, melanger(1, 0.18, part), -Math.sin((part * Math.PI) / 2)],
    avant: [0, melanger(1, 0.1, part), -Math.sin((part * Math.PI) / 2)],
    paume: [0, melanger(1, 0.05, part), -part],
  },
  jambe: {
    cuisse: [0.05, melanger(1, 0.12, part), melanger(0.03, 1, part)],
    tibia: [0, melanger(0.03, 0.08, part), 1],
  },
  bras: BRAS_VERTICAUX,
  jambeDroite: GENOU_AU_DESSUS_DE_LA_HANCHE,
});

const HANCHES_RELEVEES = 0.095;
const COUREUR_AU_SOL: Pose = {
  ...EN_APPUI_BRAS_TENDUS,
  bassin: melangerLesAxes(EN_APPUI_BRAS_TENDUS.bassin, [0, 10, -0.2], HANCHES_RELEVEES / 9.5),
  penche: (EN_APPUI_BRAS_TENDUS.penche ?? 0) + 10,
};
const JAMBE_TENDUE = COUREUR_AU_SOL.jambe;
const JAMBE_RAMENEE: Jambe = {
  cuisse: [0.06, -0.42, 0.95],
  tibia: [0, -0.24, -1],
  pointe: [0, -0.7, -0.7],
};
const JAMBE_QUI_PASSE: Jambe = {
  cuisse: [0.06, -0.9, 0.2],
  tibia: [0, 0.16, -1],
  pointe: [0, -0.4, -0.9],
};

const GENOU_AU_COUDE: Jambe = {
  cuisse: [0.85, -0.16, 0.7],
  tibia: [0, -0.26, -1],
  genou: [1, 0, 0.4],
};
export const ramenerLeGenouAuCoude = (part: number): Partial<Pose> => ({
  bras: EN_APPUI_BRAS_TENDUS.bras,
  brasDroit: EN_APPUI_BRAS_TENDUS.bras,
  jambeDroite: EN_APPUI_BRAS_TENDUS.jambe,
  jambe:
    part === 0
      ? EN_APPUI_BRAS_TENDUS.jambe
      : {
          ...GENOU_AU_COUDE,
          cuisse: [
            selon(part, 0.05, 0.6, 0.85),
            selon(part, -0.28, -0.42, -0.16),
            selon(part, -1, -0.15, 0.7),
          ],
          tibia: [0, selon(part, -0.2, -0.24, -0.26), -1],
          pointe: [0, -0.7, -0.7],
        },
});

export const COUDE_DEVANT: Bras = {
  bras: [0.18, -0.85, 0.5],
  avant: [-0.2, 0.5, 0.85],
  prise: [0, 1, 0],
};
export const COUDE_DERRIERE: Bras = {
  bras: [0.25, -0.7, -0.7],
  avant: [0, -0.35, 0.95],
  prise: [0, 1, 0],
};
const COUDE_AU_CORPS: Bras = {
  bras: [0.2, -0.98, -0.1],
  avant: [-0.1, 0.05, 1],
  prise: [0, 1, 0],
};

interface TempsDeCourse {
  duree: number;
  hauteur: number;
  appui: Jambe;
  libre: Jambe;
  bras: [Bras, Bras];
}
const jambeEnVol = (cuisse: Triplet, tibia: Triplet, pointe: Triplet): Jambe => ({
  cuisse,
  tibia,
  pointe,
});

// WHY: une foulée, c'est quatre temps : la pose sous le bassin, l'appui qui amortit, la poussée
// jambe tendue derrière, puis la suspension. Le talon libre passe sous la fesse.
const UNE_FOULEE: TempsDeCourse[] = [
  {
    duree: 0.09,
    hauteur: 0.868,
    appui: { pied: [0.075, 0, 0.13], talon: 2, genou: [0.05, 0, 1] },
    libre: jambeEnVol([0.03, -0.95, -0.22], [0, -0.22, -1], [0, -0.9, -0.5]),
    bras: [COUDE_AU_CORPS, COUDE_AU_CORPS],
  },
  {
    duree: 0.09,
    hauteur: 0.855,
    appui: { pied: [0.075, 0, -0.06], genou: [0.05, 0, 1] },
    libre: jambeEnVol([0.03, -0.9, 0.4], [0, -0.35, -0.95], [0, -1, -0.1]),
    bras: [COUDE_AU_CORPS, COUDE_AU_CORPS],
  },
  {
    duree: 0.1,
    hauteur: 0.9,
    appui: { pied: [0.075, 0, -0.45], talon: 48, genou: [0.05, 0, 1] },
    libre: jambeEnVol([0.04, -0.42, 0.9], [0, -0.96, -0.24], [0, -0.25, 1]),
    bras: [COUDE_DEVANT, COUDE_DERRIERE],
  },
  {
    duree: 0.1,
    hauteur: 0.925,
    appui: jambeEnVol([0.03, -0.88, -0.46], [0, -0.62, -0.78], [0, -0.95, -0.3]),
    libre: jambeEnVol([0.04, -0.62, 0.78], [0, -1, 0.02], [0, -0.1, 1]),
    bras: [COUDE_DEVANT, COUDE_DERRIERE],
  },
];

const courir = (): Cle[] =>
  ([1, -1] as const).flatMap((cote) =>
    UNE_FOULEE.map(({ duree, hauteur, appui, libre, bras: [cotePose, coteLibre] }) => {
      const temps: Omit<Pose, 'bras' | 'jambe'> = {
        bassin: [0, hauteur, 0],
        penche: 9,
        tete: -4,
      };
      return {
        duree,
        pose:
          cote > 0
            ? { ...temps, bras: cotePose, brasDroit: coteLibre, jambe: appui, jambeDroite: libre }
            : { ...temps, bras: coteLibre, brasDroit: cotePose, jambe: libre, jambeDroite: appui },
      };
    }),
  );

export const marcher = (devant: Jambe, derriere: Jambe): Pose => ({
  bassin: [0, 0.865, 0],
  bras: { bras: [0.2, -1, 0], avant: [0.04, -1, 0.06], prise: [0, 0, 1] },
  jambe: devant,
  jambeDroite: derriere,
});

export const PAS_AVANT: Jambe = { pied: [0.09, 0, 0.26], talon: -10, genou: [0.05, 0, 1] };
export const PAS_ARRIERE: Jambe = { pied: [0.09, 0, -0.36], talon: 32, genou: [0.05, 0, 1] };

const sauterBrasEnCercle = (part: number): Pose => {
  const ecart = melanger(0.09, 0.4, part);
  const enLAir = Math.sin(Math.PI * part);
  return {
    ...surLesPieds({
      ecart,
      ouverture: 10,
      tibia: 9 - 4 * enLAir,
      cuisse: 12 - 6 * enLAir,
      resserre: (Math.asin((ecart - 0.0937) / 0.826) * 180) / Math.PI,
      hauteur: 0.05 * enLAir,
      talon: 12 + 26 * enLAir,
    }),
    bras: { ...enArc({ elevation: melanger(8, 166, part), flexion: 8 }), paume: undefined },
  };
};

const PRISE_SUSPENDUE = 0.42;
export const pendu = (tronc: Omit<Appui, 'bassin'>, recul: number): Pose =>
  pendreA(tronc, PRISE_SUSPENDUE, recul);

const releverLesJambes = (part: number): Pose =>
  pendu(
    {
      penche: selon(part, 2, -8, -20, -30),
      dos: selon(part, 0, 4, 11, 20),
      tete: 6,
      omoplates: 4,
      haussement: melanger(4, -4, Math.min(1, part * 3)),
      jambe: {
        cuisse: [0.05, selon(part, -1, -0.8, -0.3, 0.22), selon(part, 0.05, 0.6, 0.95, 1)],
        tibia: [0, selon(part, -1, -0.85, -0.36, 0.16), selon(part, 0, 0.52, 0.93, 1)],
        genou: [0, selon(part, 0, 0.6, 0.9, 1), selon(part, 1, 0.8, 0.4, 0)],
        pointe: [0, selon(part, -0.8, -0.5, 0.1, 0.7), 1],
      },
    },
    melanger(0.03, 0.12, part),
  );

export const releverLesGenoux = (part: number): Pose =>
  pendu(
    {
      penche: selon(part, 2, -8, -20, -32),
      dos: selon(part, 0, 6, 16, 28),
      tete: 6,
      omoplates: 4,
      haussement: melanger(4, -4, Math.min(1, part * 3)),
      jambe: {
        cuisse: [0.05, selon(part, -1, -0.72, -0.05, 0.5), selon(part, 0.05, 0.7, 1, 1)],
        tibia: [0, -1, selon(part, -0.04, -0.4, -0.2, 0.02)],
        genou: [0, selon(part, 0, 0.5, 1, 1), 1],
      },
    },
    melanger(0.03, 0.09, part),
  );

// WHY: les hanches ne bougent pas, sinon ce sont les fessiers qui tirent la charge en s'asseyant.
// Seule la colonne s'enroule : les coudes descendent vers les cuisses, mains collées à la tête.
export const enroulerSousLaPoulie = (part: number): Pose => ({
  ...aGenoux(-9),
  penche: melanger(16, 34, part),
  dos: selon(part, 0, 24, 46, 62),
  tete: selon(part, 4, 12, 16, 18),
  bras: surLeBuste([0.1, 1.6, 0.17], [0.55, -1, 0.5], POUCES_EN_HAUT),
});

export const enroulerLaCorde = (part: number): Pose => ({
  ...enroulerSousLaPoulie(part),
  bras: surLeBuste([0.155, 1.69, 0.15], [0.6, -1, 0.45], POUCES_EN_HAUT),
});

const MAINS_AU_SOL: Bras = { ...EN_APPUI_BRAS_TENDUS.bras, coude: [0.8, 0.2, -0.6] };
export const ACCROUPI_MAINS_AU_SOL: Pose = {
  bassin: [0, 0.41, -0.05],
  penche: 74,
  tete: -24,
  bras: MAINS_AU_SOL,
  jambe: { pied: [0.17, 0, 0], talon: 30, ouverture: 12, genou: [0.5, 0, 1] },
};
export const PIEDS_QUI_VOLENT: Pose = {
  ...EN_APPUI_BRAS_TENDUS,
  bassin: [0, 0.52, -0.02],
  penche: 86,
  bras: MAINS_AU_SOL,
  jambe: { pied: [0.13, 0.12, -0.42], talon: 70, genou: [0.2, 0, 1] },
};
const DETENTE: Pose = {
  bassin: [0, 1.12, 0],
  tete: 4,
  bras: { bras: [0.25, 1, 0.1], avant: [0, 1, 0], paume: [0, 1, 0] },
  jambe: { pied: [0.12, 0.2, -0.05], talon: 58, genou: [0.2, 0, 1] },
};

const ANCRE_HAUTE: Triplet = [1.15, 2.05, 0.1];

// WHY: la rotation part des hanches et du pied arrière qui pivote. Bras presque tendus, ils ne font
// que transmettre ; pieds figés, ce sont les lombaires qui tourneraient.
const fendreEnDiagonale = (part: number): Pose => {
  const tourne = melanger(46, -46, part);
  return {
    bassin: [0, melanger(0.858, 0.815, part), 0],
    torsion: tourne,
    penche: melanger(-3, 13, part),
    tete: melanger(0, -6, part),
    bras: surLeBuste(
      [0.05, selon(part, 1.62, 1.36, 1.05), selon(part, 0.42, 0.52, 0.35)],
      [1, -0.4, 0],
      POUCES_EN_HAUT,
    ),
    jambe: {
      pied: [0.26, 0, 0],
      ouverture: melanger(34, -14, part),
      talon: 16 * part,
      genou: [0.3, 0, 1],
    },
    jambeDroite: {
      pied: [0.26, 0, 0],
      ouverture: melanger(-14, 34, part),
      talon: 16 * (1 - part),
      genou: [0.3, 0, 1],
    },
  };
};

export const BARRE_DE_TRACTION: Decor[] = [BARRE_FIXE];

export const TRONC = differer({
  crunch: () => ({
    azimut: 62,
    cles: repeter((part) => auSol({ ...enroule(part, -84, 38), bras: MAINS_AUX_TEMPES }), {
      ...LENTEMENT,
      aller: 1,
      enHaut: 0.5,
    }),
  }),
  releveDeBuste: () => ({
    azimut: 62,
    cles: repeter(
      (part) => {
        const pose = auSol({ ...enroule(part, -14, selon(part, 0, 34, 34, 22)) });
        return {
          ...pose,
          bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.092, part), 0],
          bras: MAINS_AUX_TEMPES,
        };
      },
      { ...LENTEMENT, aller: 1.4, retour: 2, paliers: 7 },
    ),
  }),
  crunchCroise: () => ({
    azimut: 58,
    continu: true,
    cles: ([1, -1] as const).map((cote) => {
      const pliee: Jambe = { cuisse: [0.04, 0.95, 0.35], tibia: [0, -0.05, 1] };
      const tendue: Jambe = { cuisse: [0.04, 0.24, 1], tibia: [0, 0.16, 1] };
      return {
        duree: 0.95,
        pause: 0.12,
        pose: auSol({
          penche: -80,
          dos: 38,
          tete: 8,
          torsion: cote * 34,
          bras: MAINS_AUX_TEMPES,
          jambe: cote > 0 ? tendue : pliee,
          jambeDroite: cote > 0 ? pliee : tendue,
        }),
      };
    }),
  }),
  releveDeJambes: () => ({
    azimut: 64,
    cles: repeter(
      (part) => {
        const angle = melanger(5, 88, part) / EN_DEGRES;
        const axe: Triplet = [0.04, Math.sin(angle), Math.cos(angle)];
        return auSol({
          jambe: {
            cuisse: axe,
            tibia: axe,
            genou: [0, Math.cos(angle), -Math.sin(angle)],
            pointe: [0, Math.sin(angle) + 0.4, Math.cos(angle)],
          },
        });
      },
      { ...LENTEMENT, aller: 1.3, retour: 2.1 },
    ),
  }),
  crunchInverse: () => ({
    azimut: 64,
    cles: repeter(
      (part) =>
        auSol({
          bassin: [0, melanger(DOS_PLAQUE.bassin[1], 0.215, part), melanger(0, -0.05, part)],
          penche: melanger(DOS_PLAQUE.penche!, -124, part),
          dos: melanger(DOS_PLAQUE.dos!, 40, part),
          jambe: {
            cuisse: [0.05, melanger(1, 0.72, part), melanger(0.12, -0.68, part)],
            tibia: [0, melanger(0.05, 0.62, part), melanger(1, 0.78, part)],
          },
        }),
      { ...LENTEMENT, aller: 1 },
    ),
  }),
  jambesSuspendues: () => ({
    azimut: 66,
    decor: BARRE_DE_TRACTION,
    cles: repeter(releverLesJambes, { ...LENTEMENT, retour: 2 }),
  }),
  genouxSuspendus: () => ({
    azimut: 66,
    decor: BARRE_DE_TRACTION,
    cles: repeter(releverLesGenoux, LENTEMENT),
  }),
  rotationRusse: () => ({
    porte: 'jointes',
    azimut: 35,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 0.95,
      pause: 0.15,
      pose: {
        bassin: [0, 0.11, 0],
        penche: -40,
        dos: 12,
        tete: 14,
        torsion: cote * 46,
        bras: surLeBuste([0.05, 1.14, 0.36], [1, -0.5, 0], [0, 1, 0]),
        jambe: { cuisse: [0.08, 0.62, 0.8], tibia: [0, -0.28, 1] },
      },
    })),
  }),
  planche: () => ({ azimut: 58, cles: [{ duree: 1, pose: PLANCHE_SUR_LES_COUDES }] }),
  plancheBrasTendus: () => ({ azimut: 58, cles: [{ duree: 1, pose: EN_APPUI_BRAS_TENDUS }] }),
  grimpeur: () => ({
    azimut: 58,
    continu: true,
    cles: ([1, -1] as const).map((cote) => {
      const pose = (gauche: Jambe, droite: Jambe): Pose => ({
        ...COUREUR_AU_SOL,
        jambe: cote > 0 ? gauche : droite,
        jambeDroite: cote > 0 ? droite : gauche,
      });
      return {
        duree: 0.42,
        pause: 0.04,
        effort: 'passage',
        par: [{ part: 0.5, pose: pose(JAMBE_QUI_PASSE, JAMBE_QUI_PASSE) }],
        pose: pose(JAMBE_TENDUE, JAMBE_RAMENEE),
      };
    }),
  }),
  roueAbdos: () => ({
    azimut: 64,
    decor: [{ type: 'roue' }],
    cles: repeter(rouler(0.13, 0.095), ROULER),
  }),
  crunchPoulie: () => ({
    porte: 'mains',
    azimut: 60,
    ancre: [0, 2.1, 0.86],
    attelage: 'corde',
    cles: repeter(enroulerLaCorde, LENTEMENT),
  }),
  bucheron: () => ({
    porte: 'jointes',
    azimut: 24,
    ancre: ANCRE_HAUTE,
    ancreUnique: true,
    cles: repeter(fendreEnDiagonale, { aller: 1, retour: 1.6, enHaut: 0.25, enBas: 0.25 }),
  }),
  pallof: () => ({
    porte: 'jointes',
    azimut: 40,
    ancre: [1.2, 1.26, 0.2],
    ancreUnique: true,
    cles: repeter(
      (part) => ({
        ...surLesPieds({ ecart: 0.2, ouverture: 10, tibia: 8, cuisse: 11 }),
        bras: surLeBuste(
          [0.05, melanger(1.24, 1.28, part), melanger(0.19, 0.48, part)],
          [1, -0.7, 0],
          POUCES_EN_HAUT,
        ),
      }),
      { aller: 1.1, retour: 1.4, enHaut: 0.9 },
    ),
  }),
  scarabee: () => ({
    azimut: 58,
    cles: alterner({
      neutre: SUR_LE_DOS,
      chemin: abaisserBrasEtJambe,
      aller: 1.4,
      retour: 1.1,
      tenue: 0.4,
      effort: 'excentrique',
    }),
  }),
  chienOiseau: () => ({
    azimut: 62,
    cles: alterner({
      neutre: QUATRE_APPUIS,
      chemin: tendreBrasEtJambe,
      aller: 1.1,
      retour: 1.1,
      tenue: 0.9,
      repos: 0.2,
    }),
  }),
  course: () => ({ azimut: 66, continu: true, cles: courir() }),
  jumpingJack: () => ({
    azimut: 15,
    continu: true,
    cles: repeter(sauterBrasEnCercle, {
      aller: 0.42,
      retour: 0.42,
      enBas: 0.05,
      enHaut: 0.05,
      paliers: 3,
      effortAller: 'explosif',
      effortRetour: 'passage',
    }),
  }),
  burpee: () => ({
    azimut: 58,
    cles: [
      { duree: 0.6, pause: 0.2, effort: 'passage', pose: debout() },
      { duree: 0.5, effort: 'excentrique', pose: ACCROUPI_MAINS_AU_SOL },
      {
        duree: 0.4,
        effort: 'explosif',
        par: [{ part: 0.5, pose: PIEDS_QUI_VOLENT }],
        pose: EN_APPUI_BRAS_TENDUS,
      },
      { duree: 0.55, effort: 'excentrique', pose: POITRINE_AU_SOL },
      { duree: 0.5, effort: 'concentrique', pose: EN_APPUI_BRAS_TENDUS },
      {
        duree: 0.4,
        effort: 'explosif',
        par: [{ part: 0.5, pose: PIEDS_QUI_VOLENT }],
        pose: ACCROUPI_MAINS_AU_SOL,
      },
      { duree: 0.45, effort: 'explosif', pose: DETENTE },
    ],
  }),
});
