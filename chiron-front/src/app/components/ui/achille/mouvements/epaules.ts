import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import {
  EN_DEGRES,
  Repetition,
  enCharniere,
  melanger,
  repeter,
  selon,
  surLeThorax,
} from './appuis';
import { PETITS_DISQUES, dessiner, installer } from './bancs';
import {
  ADOSSE_A_QUINZE,
  ADOSSE_JUSQU_AUX_EPAULES,
  selonLElevationAssise,
  selonLOiseauAssis,
  selonLOiseauDebout,
} from './leves';
import {
  Arc,
  BRAS_AU_ZENITH,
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
import { MAIN_LIBRE, MAIN_SUR_LA_HANCHE, TABOURET, assis } from './postures';
import {
  ASSISE_DROITE,
  ASSIS_ADOSSE,
  DEBOUT_GAINE,
  DERRIERE_LA_BARRE,
  FRONTALE,
  LATERALE,
  LEVER,
  OUVRIR,
  PENCHE_VERS_L_AVANT,
  POUSSER,
  auDessusDesEpaules,
  lateralement,
  surParalleles,
} from './poussee';
import { ELEVATION_A_LA_MACHINE, OISEAU_A_LA_MACHINE, OISEAU_A_LA_POULIE } from './releves';
import { ASSIS_D_APLOMB } from './tirants';

export const FACE_A_FACE = {
  plan: 32,
  bas: 44,
  prises: [PAUMES_FACE_A_FACE, PAUMES_FACE_A_FACE] as [Triplet, Triplet],
};

export const uneMain = (
  appui: Omit<Pose, 'bras'>,
  chemin: (part: number) => Bras,
  repos: Bras,
  tempo: Repetition,
): Cle[] => repeter((part) => ({ ...appui, bras: chemin(part), brasDroit: repos }), tempo);

const enPoussantUnBras = (part: number): Pose => {
  const pose = { ...DEBOUT_GAINE, haussement: selon(part, 0, 2, 9), flanc: selon(part, 0, -1, -3) };
  return {
    ...pose,
    bras: auDessusDesEpaules(pose, part, {
      plan: 45,
      bas: 46,
      prises: [PAUMES_FACE_A_FACE, PRONATION],
      ecartEnHaut: 0.24,
    }),
    brasDroit: MAIN_SUR_LA_HANCHE,
  };
};

const balancerLesBras = (part: number): Pose => {
  const monter = (chemin: number): Bras => {
    const haussement = melanger(0, 9, chemin);
    return {
      ...auDessusDesEpaules({ ...DEBOUT_GAINE, haussement }, chemin, FACE_A_FACE),
      haussement,
    };
  };
  return { ...DEBOUT_GAINE, bras: monter(part), brasDroit: monter(1 - part) };
};

// WHY: l'Arnold n'est pas un développé avec une torsion au bout. Les coudes partent devant, paumes
// vers soi, s'ouvrent pendant que la main tourne, et la poussée ne commence qu'une fois ouverts.
function arnold(part: number): Pose {
  const pose = { ...ASSIS_ADOSSE, haussement: selon(part, 0, 0, 3, 9) };
  const enHaut = auDessusDesEpaules(pose, 1).main!;
  const [, epauleY, epauleZ] = lEpaule(pose);
  const etapes: Triplet[] = [
    [0.19, epauleY + 0.07, epauleZ + 0.3],
    [0.36, epauleY + 0.13, epauleZ + 0.2],
    [0.46, epauleY + 0.3, epauleZ + 0.08],
    [0.36, (epauleY + 0.3 + enHaut[1]) / 2 + 0.04, epauleZ + 0.05],
    enHaut,
  ];
  const main = [0, 1, 2].map((axe) => selon(part, ...etapes.map((e) => e[axe]))) as Triplet;
  return {
    ...pose,
    bras: {
      main,
      coude: melangerLesAxes(coudeSous(main, lEpaule(pose), [0, 1, 0]), [1, 0, 0.4], part ** 3),
      prise: [selon(part, 1, 0.4, -0.7, -1, -1), 0, selon(part, 0, -1, -0.7, 0, 0)],
    },
  };
}

function derriereLaNuque(part: number): Pose {
  const pose = {
    ...DEBOUT_GAINE,
    bassin: [0, 0.912, 0] as Triplet,
    penche: 2,
    tete: selon(part, 14, 14, 6, 2),
    haussement: selon(part, 0, 3, 12),
    omoplates: melanger(12, 4, part),
  };
  const [basY, basZ] = surLeThorax(pose, [0.265, -0.105]);
  const enHaut = lEpaule({ ...pose, haussement: 12 }, BRAS_AU_ZENITH);
  const main: Triplet = [
    0.47,
    melanger(basY, hauteurBrasTendus(enHaut, 0.47, basZ + 0.03) + 0.004, part),
    basZ + 0.03 * part,
  ];
  return {
    ...pose,
    bras: {
      main,
      coude: melangerLesAxes(coudeSous(main, lEpaule(pose), [0.05, 1, 0]), [1, 0, 0.1], part ** 2),
      prise: PRONATION,
    },
  };
}

export const BUSTE_A_PLAT: Omit<Pose, 'bras'> = {
  ...enCharniere(74, { tibia: 9 }),
  dos: -4,
  tete: -20,
};
export const OISEAU = (part: number): Arc => ({
  elevation: melanger(4, 90, part),
  plan: 76,
  flexion: melanger(18, 16, part),
  pli: [-0.4 * (1 - part), -part, 0.5],
  prise: POUCES_DEVANT,
});

export const ouvrirDansLeDos = (appui: Omit<Pose, 'bras'>, arc = OISEAU): Cle[] =>
  repeter(
    (part) => ({ ...appui, omoplates: melanger(-6, 12, part), bras: enArc(arc(part)) }),
    OUVRIR,
  );

const COUDE_CONTRE_LE_FLANC: Triplet = [0.24, -1, 0.12];

export const tournerLeBras =
  (de: number, a: number) =>
  (part: number): Bras => {
    const angle = (melanger(de, a, part) * Math.PI) / 180;
    return {
      bras: COUDE_CONTRE_LE_FLANC,
      avant: [Math.sin(angle), 0.02, Math.cos(angle)],
      coude: [0, 0, -1],
      prise: POUCES_EN_HAUT,
    };
  };

export const SOCLE_DU_LANDMINE: Triplet = [0, 0.03, 1.7];
const RAYON_DU_LANDMINE = 1.94;

export function surLArcDuLandmine(part: number, x: number, prise: Triplet, seul: boolean): Pose {
  const angle = (melanger(42, 56, part) * Math.PI) / 180;
  const pose: Omit<Pose, 'bras'> = {
    bassin: [0, 0.905, melanger(-0.05, -0.02, part)],
    penche: melanger(6, 15, part),
    dos: -3,
    tete: melanger(-4, -10, part),
    haussement: melanger(0, 8, part),
    omoplates: melanger(8, -8, part),
    jambe: { pied: [0.14, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] },
  };
  const main: Triplet = [
    x,
    SOCLE_DU_LANDMINE[1] + RAYON_DU_LANDMINE * Math.sin(angle),
    SOCLE_DU_LANDMINE[2] - RAYON_DU_LANDMINE * Math.cos(angle),
  ];
  const sens: Triplet = [0, 0.75, 0.6];
  return {
    ...pose,
    bras: {
      main,
      coude: melangerLesAxes(coudeSous(main, lEpaule(pose), sens), [0.8, -0.6, 0], part),
      prise,
    },
    ...(seul && { brasDroit: MAIN_SUR_LA_HANCHE }),
  };
}

export const ASSIS_AU_SOL: Omit<Pose, 'bras'> = {
  bassin: [0, 0.115, 0],
  penche: 2,
  dos: -2,
  jambe: { cuisse: [0.4, 0.01, 1], tibia: [0.36, -0.04, 1], pointe: [0.3, 0.9, 0.3] },
};

const coudesHauts =
  (devant: (part: number) => number, bas: number) =>
  (part: number): Pose => ({
    ...DERRIERE_LA_BARRE,
    haussement: selon(part, -2, 0, 8),
    omoplates: 2,
    bras: {
      main: [0.24, melanger(bas, 1.29, part), devant(part)],
      coude: [1, melanger(-0.2, 0.8, part), 0.1],
      prise: PRONATION,
    },
  });
const LE_LONG_DU_CORPS = (part: number) => selon(part, 0.138, 0.146, 0.126);
const SUR_LES_RAILS = () => 0.128;

// WHY: la corde vient au front, les mains finissent plus hautes et plus en arrière que les coudes.
// C'est la rotation externe qui distingue ce tirage d'un rowing haut.
export const auVisage = (part: number): Pose => {
  const pose = {
    ...DEBOUT_GAINE,
    bassin: [0, 0.905, -0.05] as Triplet,
    penche: melanger(3, -5, part),
    omoplates: melanger(-10, 14, part),
  };
  return {
    ...pose,
    bras: {
      main: [
        selon(part, 0.06, 0.18, 0.33),
        selon(part, 1.53, 1.58, 1.64),
        selon(part, 0.52, 0.26, 0.04),
      ],
      coude: [1, melanger(-0.3, -0.5, part), -0.15],
      avecLeBuste: true,
      pronation: melanger(125, 75, part),
    },
  };
};

const FRONT_SUR_LE_BANC: Decor[] = [
  { type: 'banc', de: [0, 0.98, 0.62], a: [0, 0.98, 1.05], largeur: 0.32 },
];

const AXE_DE_L_ELEVATION: Triplet = [0.22, 1.05, -0.4];
const COLONNE_DE_L_ELEVATION = -0.6;
const AXE_DE_L_OISEAU: Triplet = [0.3, 1.9, 0.1];
const POITRINE_AU_COUSSIN = -2;

export const EPAULES = differer({
  developpeArnold: () => ({
    porte: 'mains',
    azimut: 34,
    decor: dessiner(ASSISE_DROITE),
    cles: repeter(arnold, { ...POUSSER, aller: 1.7, retour: 2.1, paliers: 7 }),
  }),
  developpeUnBras: () => ({ porte: 'mains', azimut: 32, cles: repeter(enPoussantUnBras, POUSSER) }),
  developpeAlterne: () => ({
    porte: 'mains',
    azimut: 32,
    cles: repeter(balancerLesBras, { aller: 1.4, retour: 1.4, enBas: 0.25, enHaut: 0.25 }),
  }),
  developpeNuque: () => ({
    porte: 'mains',
    azimut: 130,
    disques: PETITS_DISQUES,
    cles: repeter(derriereLaNuque, POUSSER),
  }),
  elevationLateraleAssise: () => ({
    porte: 'mains',
    azimut: 20,
    ancre: [-0.9, 0.12, 0.16],
    pivot: [0.24, 1.09, -0.32],
    decor: [TABOURET],
    cles: lateralement({ ...assis(), penche: 6, tete: -4 }, LATERALE),
  }),
  elevationLateraleMachine: () => ({
    porte: 'mains',
    azimut: 24,
    pivot: AXE_DE_L_ELEVATION,
    leviers: { forme: 'laterale', colonne: COLONNE_DE_L_ELEVATION },
    decor: dessiner(ADOSSE_JUSQU_AUX_EPAULES),
    pourLaStatue: selonLElevationAssise(
      ELEVATION_A_LA_MACHINE,
      AXE_DE_L_ELEVATION,
      COLONNE_DE_L_ELEVATION,
      { ...LEVER, enHaut: 0.5 },
    ),
    cles: lateralement(installer(ADOSSE_A_QUINZE, { pont: 8, omoplates: 4 }), (part) => {
      const elevation = melanger(12, 88, part);
      const angle = elevation / EN_DEGRES;
      return {
        elevation,
        plan: 70,
        flexion: 88,
        pli: [0, 0.12, 1],
        prise: [-Math.sin(angle), Math.cos(angle), 0],
      };
    }),
  }),
  elevationLateraleUnBras: () => ({
    porte: 'mains',
    azimut: 20,
    ancre: [-0.75, 0.12, 0.12],
    ancreUnique: true,
    cles: uneMain(PENCHE_VERS_L_AVANT, (part) => enArc(LATERALE(part)), MAIN_LIBRE, LEVER),
  }),
  elevationFrontaleUnBras: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: [0.22, 0.12, -0.8],
    ancreUnique: true,
    cles: uneMain(DEBOUT_GAINE, (part) => enArc(FRONTALE(part)), MAIN_LIBRE, LEVER),
  }),
  elevationFrontaleADeuxMains: () => ({
    porte: 'jointes',
    azimut: 60,
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        bras: plierLeCoude(DEBOUT_GAINE, {
          bras: [-0.12, -Math.cos(melanger(0.42, 1.6, part)), Math.sin(melanger(0.42, 1.6, part))],
          flexion: 14,
          vers: [-1, 0.2, 0.2],
          ecart: 0.11,
          prise: melangerLesAxes([0, 0.4, 1], POUCES_EN_HAUT, part),
        }),
      }),
      LEVER,
    ),
  }),
  elevationDiagonale: () => ({
    porte: 'mains',
    azimut: 30,
    cles: lateralement(DEBOUT_GAINE, (part) => ({
      elevation: melanger(8, 92, part),
      plan: 52,
      flexion: 8,
      pli: [0, 1, 0.8],
      prise: melangerLesAxes(POUCES_DEVANT, POUCES_EN_HAUT, part),
    })),
  }),
  oiseau: () => ({ porte: 'mains', azimut: 36, cles: ouvrirDansLeDos(BUSTE_A_PLAT) }),
  oiseauAssis: () => ({
    porte: 'mains',
    azimut: 36,
    decor: [{ type: 'banc', de: [0, 0.4, 0.14], a: [0, 0.4, -0.5] }],
    cles: ouvrirDansLeDos(
      {
        ...assis(),
        bassin: [0, 0.54, 0],
        penche: 66,
        dos: 6,
        tete: -26,
        jambe: { pied: [0.1, 0, 0.44], genou: [0.05, 1, 0.5] },
      },
      (part) => ({ ...OISEAU(part), elevation: melanger(10, 88, part) }),
    ),
  }),
  oiseauTeteAppuyee: () => ({
    porte: 'mains',
    azimut: 36,
    decor: FRONT_SUR_LE_BANC,
    cles: ouvrirDansLeDos({ ...BUSTE_A_PLAT, tete: 6 }),
  }),
  oiseauPoulie: () => ({
    porte: 'jointes',
    azimut: 24,
    ancre: [-0.2, 1.43, 1.15],
    pourLaStatue: selonLOiseauDebout(OISEAU_A_LA_POULIE, OUVRIR),
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        omoplates: melanger(-10, 12, part),
        bras: enArc({
          elevation: 88,
          plan: melanger(-24, 92, part),
          flexion: 12,
          pli: [-1 + part, 0, part],
          prise: POUCES_EN_HAUT,
        }),
      }),
      OUVRIR,
    ),
  }),
  oiseauMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: AXE_DE_L_OISEAU,
    leviers: { forme: 'potence', colonne: 0.75 },
    pourLaStatue: selonLOiseauAssis(
      OISEAU_A_LA_MACHINE,
      POITRINE_AU_COUSSIN,
      ASSIS_D_APLOMB,
      AXE_DE_L_OISEAU,
      OUVRIR,
    ),
    decor: [
      TABOURET,
      { type: 'banc', de: [0, 0.78, 0.24], a: [0, 1.12, 0.24], dossier: true, contre: 'poitrine' },
    ],
    cles: repeter(
      (part) => ({
        ...assis(),
        penche: 3,
        omoplates: melanger(-8, 12, part),
        bras: enArc({
          elevation: 87,
          plan: melanger(8, 98, part),
          flexion: 14,
          pli: [-1 + part, 0, part],
          prise: POUCES_EN_HAUT,
        }),
      }),
      OUVRIR,
    ),
  }),
  ecarteElastique: () => ({
    porte: 'entre',
    azimut: 24,
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        omoplates: melanger(-10, 14, part),
        bras: enArc({
          elevation: 88,
          plan: melanger(2, 70, part),
          flexion: 5,
          pli: [-1 + part, 0, part],
          prise: melangerLesAxes(PRONATION, POUCES_DEVANT, part),
        }),
      }),
      OUVRIR,
    ),
  }),
  rotationExterne: () => ({
    porte: 'mains',
    azimut: 26,
    ancre: [-0.95, 1.12, 0.25],
    ancreUnique: true,
    cles: uneMain(DEBOUT_GAINE, tournerLeBras(-42, 58), MAIN_LIBRE, LEVER),
  }),
  rotationInterne: () => ({
    porte: 'mains',
    azimut: 26,
    ancre: [1.1, 1.12, 0.25],
    ancreUnique: true,
    cles: uneMain(DEBOUT_GAINE, tournerLeBras(58, -42), MAIN_LIBRE, LEVER),
  }),
  tirageMenton: () => ({
    porte: 'mains',
    sousLesPieds: true,
    ancre: [0, 0.1, 0.36],
    azimut: 42,
    disques: PETITS_DISQUES,
    cles: repeter(coudesHauts(LE_LONG_DU_CORPS, 0.875), LEVER),
  }),
  tirageMentonGuide: () => ({
    porte: 'mains',
    azimut: 42,
    cles: repeter(coudesHauts(SUR_LES_RAILS, 0.885), LEVER),
  }),
  tirageVisage: () => ({
    porte: 'jointes',
    azimut: 50,
    ancre: [0, 1.7, 1.25],
    cles: repeter(auVisage, OUVRIR),
  }),
  developpeLandmine: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: SOCLE_DU_LANDMINE,
    cles: repeter((part) => surLArcDuLandmine(part, 0.05, POUCES_EN_HAUT, false), POUSSER),
  }),
  developpeLandmineUnBras: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: [0.12, 0.03, 1.7],
    cles: repeter(
      (part) => surLArcDuLandmine(part, melanger(0.25, 0.17, part), [0, 0.6, -1], true),
      POUSSER,
    ),
  }),
  developpeAssisAuSol: () => ({
    porte: 'mains',
    azimut: 40,
    cles: repeter((part) => {
      const pose = { ...ASSIS_AU_SOL, haussement: selon(part, 0, 2, 9) };
      return {
        ...pose,
        bras: auDessusDesEpaules(pose, part, { ...FACE_A_FACE, ecartEnHaut: 0.24 }),
        brasDroit: { main: [0.23, 0.26, 0.24], coude: [1, 0.2, -0.5], paume: [0.2, -0.3, 1] },
      };
    }, POUSSER),
  }),
  appuiTendu: () => ({
    azimut: 55,
    decor: [{ type: 'paralleles', hauteur: 1.18, z: 0, ecart: 0.6 }],
    cles: [{ duree: 1, pose: { ...surParalleles(1.23, 2), haussement: -10 } }],
  }),
});
