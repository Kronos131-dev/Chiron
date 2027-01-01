import { differer } from '../differe';
import { Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  Charniere,
  GENOU_DEVERROUILLE,
  GENOU_DU_GOOD_MORNING,
  GENOU_DU_ROUMAIN,
  Repetition,
  enCharniere,
  leGenou,
  melanger,
  repeter,
  selon,
  surLesPieds,
} from './appuis';
import { BARRE_SUR_LE_DOS } from './jambes';
import {
  POUCES_DEVANT,
  PRONATION,
  VERROUILLE,
  balancier,
  brasPendants,
  contreLesCuisses,
  lEpaule,
  saisirLaBarre,
} from './membres';
import { MAIN_LIBRE, mainsDerriereLaTete, surLeBuste } from './postures';

export const COUDES_DERRIERE: Triplet = [0.4, 0, -1];
const LOMBAIRES_NEUTRES = -4;
export const DEVANT_LES_CUISSES = 0.12;
const HAUTEUR_AU_VERROUILLAGE = 0.87;
const REGARD_AU_SOL = 0.3;

export const SOULEVER: Repetition = {
  aller: 1.5,
  retour: 1.6,
  enBas: 0.55,
  enHaut: 0.45,
  paliers: 9,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
// WHY: tout en haut, les hanches avancent d'un coup sous les épaules. Relevé trop peu souvent, ce passage
// laisserait le coude plier entre deux jalons, là où la barre doit pendre à bras tendus.
const SOULEVER_DU_SOL: Repetition = { ...SOULEVER, paliers: 23 };
export const EN_DESCENDANT_D_ABORD: Repetition = {
  aller: 2,
  retour: 1.3,
  enBas: 0.2,
  enHaut: 0.3,
  paliers: 7,
  effortAller: 'excentrique',
  effortRetour: 'concentrique',
};

type Appui = Omit<Pose, 'bras'>;

export interface Souleve {
  tibia: number[];
  cuisse: number[];
  barre: number[];
  devant: number[];
  ecart?: number;
  pieds?: { ecart?: number; ouverture?: number; hauteur?: number; resserre?: [number, number] };
  prise?: Triplet;
}

export const CONVENTIONNEL: Souleve = {
  tibia: [10, 7, 4, 3, 1, -3],
  cuisse: [79, 65, 50, 37, 22, 4],
  barre: [0.225, 0.35, 0.485, 0.605, 0.71],
  devant: [0.1, 0.1, 0.104, 0.106, 0.108, DEVANT_LES_CUISSES],
  pieds: { ecart: 0.145, ouverture: 18 },
};

const sansEntrerDansLaCuisse = (appui: Appui, haut: number, devant: number): number =>
  haut > leGenou(appui)[1] ? Math.max(devant, contreLesCuisses(appui, haut)) : devant;

// WHY: un soulevé se tire en deux temps. Du sol au genou, les jambes poussent et le dos garde son
// angle ; passé le genou, les hanches avancent et le buste se redresse. La barre, elle, monte droit.
export function soulever({
  tibia,
  cuisse,
  barre,
  devant,
  ecart = 0.3,
  pieds = {},
  prise = PRONATION,
}: Souleve): (part: number) => Pose {
  const { resserre = [0, 0], ...placement } = pieds;
  const jambes = (part: number): Appui => ({
    ...surLesPieds({
      z: -0.02,
      ...placement,
      tibia: selon(part, ...tibia),
      cuisse: selon(part, ...cuisse),
      resserre: melanger(resserre[0], resserre[1], part),
    }),
    dos: melanger(LOMBAIRES_NEUTRES, 0, part),
    omoplates: melanger(2, 5, part),
  });
  const debout = { ...jambes(1), penche: 0 };
  const verrouillage = brasPendants(
    debout,
    ecart,
    contreLesCuisses(debout, HAUTEUR_AU_VERROUILLAGE),
  );
  return (part) => {
    const appui = jambes(part);
    const haut = selon(part, ...barre, verrouillage[1]);
    const main: Triplet = [
      ecart,
      haut,
      sansEntrerDansLaCuisse(appui, haut, selon(part, ...devant)),
    ];
    const pose = saisirLaBarre(appui, main);
    return {
      ...pose,
      tete: -(pose.penche ?? 0) * REGARD_AU_SOL,
      bras: { main, coude: COUDES_DERRIERE, prise, ...VERROUILLE },
    };
  };
}

// WHY: jambes raides, les tibias partent en arrière avec les hanches. La barre ne les suit plus sous les
// genoux : elle pend à l'aplomb des épaules et descend « au-dessus des pieds », comme le dit la consigne.
export const AU_DESSUS_DU_COU_DE_PIED = 0.07;
const RAIL_DEVANT_LES_CUISSES = 0.15;

export const auFilDesJambes =
  (
    buste: number,
    appui: Charniere = {},
    { ecart = 0.28, devant = [DEVANT_LES_CUISSES, 0.1, 0.082], prise = PRONATION, depart = 0 } = {},
  ) =>
  (part: number): Pose => {
    const pose = {
      ...enCharniere(melanger(depart, buste, part), {
        ...appui,
        genou: appui.genou ?? GENOU_DU_ROUMAIN,
      }),
      dos: LOMBAIRES_NEUTRES * part,
    };
    const pendue = brasPendants(pose, ecart, selon(part, ...devant));
    return {
      ...pose,
      bras: {
        main: brasPendants(pose, ecart, sansEntrerDansLaCuisse(pose, pendue[1], pendue[2])),
        coude: COUDES_DERRIERE,
        prise,
        ...VERROUILLE,
      },
    };
  };

export const sInclinerAvec =
  (bras: Bras, buste: number) =>
  (part: number): Pose => ({
    ...enCharniere(melanger(4, buste, part), { genou: GENOU_DU_GOOD_MORNING, ecart: 0.15 }),
    dos: LOMBAIRES_NEUTRES * part,
    bras,
  });

const PIED_D_APPUI = 0.075;
const BASSIN_SUR_L_APPUI = 0.045;

export const surUnPied =
  (buste: number) =>
  (part: number): Pose => {
    const penche = buste * part;
    const { bassin, jambe } = surLesPieds({
      tibia: melanger(1, 5, part),
      cuisse: melanger(2, 31, part),
      ecart: PIED_D_APPUI,
      ouverture: 5,
    });
    const angle = ((penche - 4) * Math.PI) / 180;
    const repli = 0.1 + 0.34 * (1 - part) + 0.5 * Math.sin(Math.PI * part ** 0.6) * (1 - part);
    const pose: Appui = {
      bassin: [BASSIN_SUR_L_APPUI, bassin[1], bassin[2]],
      penche,
      dos: -3 * part,
      tete: -penche * REGARD_AU_SOL,
      jambe,
      jambeDroite: {
        cuisse: [0.02, -Math.cos(angle), -Math.sin(angle)],
        tibia: [0, -Math.cos(angle + repli), -Math.sin(angle + repli)],
        genou: [0, -Math.sin(angle), Math.cos(angle)],
        pointe: [0, -Math.sin(angle + repli), Math.cos(angle + repli)],
      },
    };
    const [, , sousLEpaule] = lEpaule(pose);
    return {
      ...pose,
      bras: {
        main: brasPendants(pose, 0.25, Math.min(sousLEpaule, melanger(0.03, 0.2, part))),
        coude: COUDES_DERRIERE,
        prise: POUCES_DEVANT,
      },
    };
  };

export const BALANCER: Repetition = {
  aller: 0.62,
  retour: 0.74,
  paliers: 7,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};
export const PIEDS_LARGES = { ecart: 0.24, ouverture: 16 };

// WHY: au swing, ce sont les hanches qui lancent. Elles sont déjà tendues quand la charge passe à
// l'horizontale : les bras flottent avec un temps de retard, ils ne tirent jamais.
export const lancerDesHanches =
  (ecart: number, prise: Triplet, bras?: Bras) =>
  (part: number): Pose => {
    const appui: Appui = {
      ...surLesPieds({
        ...PIEDS_LARGES,
        tibia: selon(part, 9, 6, 2, 0, 0, 0),
        cuisse: selon(part, 45, 33, 14, 3, 1, 1),
        resserre: selon(part, 0, 3, 7, 9, 9, 9),
      }),
      penche: selon(part, 64, 47, 20, 1, -3, -2),
      dos: selon(part, -4, -4, -2, 0, 0, 0),
    };
    const angle = selon(part, -27, -12, 12, 38, 64, 86);
    return {
      ...appui,
      tete: -(appui.penche ?? 0) * REGARD_AU_SOL,
      omoplates: selon(part, 2, 2, 0, -2, -4, -4),
      bras: { main: balancier(appui, ecart, angle), coude: [1, -0.4, -0.2], prise },
      ...(bras && { brasDroit: bras }),
    };
  };

export const tirerEntreLesJambes = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ...PIEDS_LARGES,
      tibia: melanger(-2, 3, part),
      cuisse: melanger(24, 8, part),
      resserre: melanger(0, 9, part),
    }),
    penche: melanger(64, -1, part),
    dos: melanger(LOMBAIRES_NEUTRES, 0, part),
  };
  return {
    ...appui,
    tete: -(appui.penche ?? 0) * REGARD_AU_SOL,
    bras: {
      main: balancier(appui, 0.06, selon(part, -25, -12, 2, 12)),
      coude: [1, -0.2, -0.3],
      prise: POUCES_DEVANT,
    },
  };
};

const PENTE_DU_BANC_A_LOMBAIRES = 45;
export const JAMBES_EN_BIAIS: Jambe = {
  cuisse: [0.04, -0.7, -0.7],
  tibia: [0, -0.7, -0.7],
  genou: [0, -0.7, 0.7],
  pointe: [0, -0.75, 0.66],
};

export const surLeBancALombaires = (part: number): Pose => ({
  bassin: [0, 0.94, 0.04],
  penche: melanger(116, PENTE_DU_BANC_A_LOMBAIRES, part),
  dos: melanger(16, 0, part),
  tete: melanger(8, -4, part),
  bras: surLeBuste([0.12, 1.28, 0.17], [1, -0.6, -0.2], [0, 1, 0]),
  jambe: JAMBES_EN_BIAIS,
});

const vers = (degres: number): Triplet => {
  const angle = (degres * Math.PI) / 180;
  return [0.04, -Math.cos(angle), -Math.sin(angle)];
};

export const jambesDansLeVide = (gauche: number, droite = gauche): Pose => {
  const jambe = (degres: number): Jambe => ({
    cuisse: vers(degres),
    tibia: vers(degres + 3),
    genou: [0, -Math.sin((degres * Math.PI) / 180), Math.cos((degres * Math.PI) / 180)],
    pointe: vers(degres + 8),
  });
  return {
    bassin: [0, 1.02, -0.02],
    penche: 90,
    tete: -12,
    bras: { main: [0.21, 0.83, 0.5], coude: [1, 0.2, -0.4], prise: POUCES_DEVANT },
    jambe: jambe(gauche),
    jambeDroite: jambe(droite),
  };
};
export const TABLE: Decor = { type: 'banc', de: [0, 0.83, 0.08], a: [0, 0.83, 0.86], largeur: 0.4 };

export const decollerDuSol = (part: number): Pose => ({
  bassin: [0, 0.15, 0],
  penche: melanger(90, 81, part),
  dos: melanger(0, -22, part),
  tete: melanger(-6, -8, part),
  bras: {
    bras: [0.25, melanger(-0.12, 0.26, part), 1],
    avant: [0, melanger(-0.05, 0.24, part), 1],
    paume: [0, melanger(0, 0.2, part), 1],
  },
  jambe: {
    cuisse: [0.1, melanger(-0.08, 0.26, part), -1],
    tibia: [0, melanger(0, 0.26, part), -1],
    genou: [0, -1, 0],
  },
});

const RATELIER: Decor[] = [-0.79, 0.79].map((x) => ({
  type: 'caisson',
  lieu: [x, 0.1375, 0.09],
  taille: [0.24, 0.275, 0.44],
}));

const MARCHE_DU_DEFICIT = 0.08;
export const SUMO = { ecart: 0.4, ouverture: 34, resserre: [0, 21] as [number, number] };

export const CHARNIERES = differer({
  souleveDeTerre: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(soulever(CONVENTIONNEL), SOULEVER_DU_SOL),
  }),
  souleveHalteres: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(
      soulever({
        tibia: [14, 9, 5, 3, 2, 1],
        cuisse: [74, 60, 45, 30, 15, 2],
        barre: [0.31, 0.43, 0.545, 0.645, 0.73],
        devant: [0.1, 0.1, 0.095, 0.09, 0.07, 0.05],
        ecart: 0.31,
        prise: [-0.5, 0, 1],
      }),
      SOULEVER,
    ),
  }),
  souleveDeTerreSumo: () => ({
    porte: 'mains',
    azimut: 34,
    cles: repeter(
      soulever({
        tibia: [6, 5, 4, 3, 0, -4],
        cuisse: [91, 79, 65, 51, 34, 17],
        barre: [0.225, 0.33, 0.44, 0.55, 0.65],
        devant: [0.075, 0.075, 0.078, 0.088, 0.1, DEVANT_LES_CUISSES],
        ecart: 0.2,
        pieds: SUMO,
      }),
      SOULEVER,
    ),
  }),
  souleveSumoKettlebell: () => ({
    porte: 'jointes',
    azimut: 34,
    cles: repeter(
      soulever({
        tibia: [7, 5, 3, 1, 0],
        cuisse: [86, 66, 45, 23, 3],
        barre: [0.27, 0.41, 0.55, 0.67],
        devant: [0.05, 0.05, 0.065, 0.1, 0.17],
        ecart: 0.05,
        pieds: { ...SUMO, ecart: 0.36, resserre: [0, 18] },
      }),
      SOULEVER,
    ),
  }),
  souleveHexagonal: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(
      soulever({
        tibia: [22, 16, 9, 5, 3, 1],
        cuisse: [91, 74, 55, 37, 19, 2],
        barre: [0.235, 0.36, 0.49, 0.605, 0.71],
        devant: [0.05, 0.045, 0.04, 0.035, 0.03, 0.025],
        ecart: 0.32,
        prise: POUCES_DEVANT,
      }),
      SOULEVER,
    ),
  }),
  souleveDuRatelier: () => ({
    porte: 'mains',
    azimut: 60,
    decor: RATELIER,
    cles: repeter(
      soulever({
        tibia: [4, 3, 1, -3],
        cuisse: [46, 31, 16, 4],
        barre: [0.5, 0.61, 0.71],
        devant: [0.086, 0.096, 0.104, DEVANT_LES_CUISSES],
      }),
      SOULEVER,
    ),
  }),
  souleveEnDeficit: () => ({
    porte: 'mains',
    azimut: 60,
    decor: [{ type: 'caisson', lieu: [0, MARCHE_DU_DEFICIT / 2, 0.02], taille: [0.62, 0.08, 0.5] }],
    cles: repeter(
      soulever({
        ...CONVENTIONNEL,
        tibia: [18, 13, 6, 3, 0, -3],
        cuisse: [92, 74, 54, 36, 18, 4],
        barre: [0.225, 0.37, 0.53, 0.67, 0.785],
        devant: [0.088, 0.088, 0.092, 0.1, 0.106, DEVANT_LES_CUISSES],
        pieds: { hauteur: MARCHE_DU_DEFICIT },
      }),
      SOULEVER,
    ),
  }),
  souleveArrache: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(
      soulever({
        ...CONVENTIONNEL,
        tibia: [17, 12, 5, 3, 0, -3],
        cuisse: [89, 73, 55, 37, 19, 4],
        barre: [0.225, 0.36, 0.51, 0.645, 0.76],
        devant: [0.1, 0.098, 0.1, 0.105, 0.108, DEVANT_LES_CUISSES],
        ecart: 0.52,
      }),
      SOULEVER,
    ),
  }),
  souleveRoumain: () => ({
    porte: 'mains',
    ancre: [0.13, 0.03, 0.05],
    azimut: 68,
    cles: repeter(auFilDesJambes(68), EN_DESCENDANT_D_ABORD),
  }),
  souleveRoumainHalteres: () => ({
    porte: 'mains',
    ancre: [0.13, 0.03, 0.05],
    azimut: 64,
    cles: repeter(
      auFilDesJambes(68, {}, { ecart: 0.24, devant: [0.13, 0.12, 0.115], prise: [-1, 0, 0.35] }),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveJambesTendues: () => ({
    porte: 'mains',
    azimut: 68,
    cles: repeter(
      auFilDesJambes(
        82,
        { genou: GENOU_DEVERROUILLE },
        { devant: [DEVANT_LES_CUISSES, 0.1, AU_DESSUS_DU_COU_DE_PIED] },
      ),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveJambesTenduesGuide: () => ({
    porte: 'mains',
    azimut: 68,
    cles: repeter(
      auFilDesJambes(
        76,
        { genou: GENOU_DEVERROUILLE },
        { devant: [RAIL_DEVANT_LES_CUISSES, RAIL_DEVANT_LES_CUISSES], depart: 6 },
      ),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
  souleveUneJambe: () => ({
    porte: 'mains',
    azimut: 70,
    cles: repeter(surUnPied(76), { ...EN_DESCENDANT_D_ABORD, enBas: 0.35 }),
  }),
  goodMorning: () => ({
    porte: 'dos',
    azimut: 68,
    cles: repeter(sInclinerAvec(BARRE_SUR_LE_DOS, 66), EN_DESCENDANT_D_ABORD),
  }),
  goodMorningLibre: () => ({
    azimut: 68,
    cles: repeter(sInclinerAvec(mainsDerriereLaTete([1, 0.1, -0.1]), 70), EN_DESCENDANT_D_ABORD),
  }),
  swing: () => ({
    porte: 'jointes',
    azimut: 66,
    continu: true,
    cles: repeter(lancerDesHanches(0.05, PRONATION), BALANCER),
  }),
  swingUnBras: () => ({
    porte: 'mains',
    azimut: 62,
    continu: true,
    cles: repeter(lancerDesHanches(0.09, PRONATION, MAIN_LIBRE), BALANCER),
  }),
  tirageEntreLesJambes: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0.02, 0.32, -1.15],
    cles: repeter(tirerEntreLesJambes, { ...SOULEVER, enBas: 0.2 }),
  }),
  extensionLombaire: () => ({
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.78, 0.08], a: [0, 0.6, -0.1], largeur: 0.42 },
      { type: 'boudin', membre: 'chevilles', devant: -0.09 },
    ],
    cles: repeter(surLeBancALombaires, { aller: 1.5, retour: 1.9, enBas: 0.2, enHaut: 0.45 }),
  }),
  superman: () => ({
    azimut: 72,
    cles: repeter(decollerDuSol, { aller: 1, retour: 1.3, enHaut: 0.8, enBas: 0.3 }),
  }),
  extensionInversee: () => ({
    azimut: 72,
    decor: [TABLE],
    cles: repeter((part) => jambesDansLeVide(melanger(2, 92, part)), {
      aller: 1.2,
      retour: 1.7,
      enHaut: 0.45,
      enBas: 0.15,
    }),
  }),
  battementsSurLeVentre: () => ({
    azimut: 72,
    decor: [TABLE],
    continu: true,
    cles: repeter((part) => jambesDansLeVide(melanger(104, 78, part), melanger(78, 104, part)), {
      aller: 0.42,
      retour: 0.42,
      paliers: 1,
    }),
  }),
});
