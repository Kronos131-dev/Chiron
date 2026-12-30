import { differer } from '../differe';
import { Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  Repetition,
  Sagittal,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
  EN_DEGRES,
} from './appuis';
import { DECLINE, assisA, dessiner, installer } from './bancs';
import { BARRE_SUR_LE_DOS } from './jambes';
import {
  BRAS_JUSQU_A_LA_PAUME,
  POUCES_DEVANT,
  PRONATION,
  coudeSous,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
} from './membres';
import { TABOURET, assis, mainOuverteSurLeBuste } from './postures';
import { EN_APPUI_BRAS_TENDUS } from './poussee';
import {
  GENOUX_PLIES,
  MAINS_AUX_TEMPES,
  ROULER,
  alterner,
  auSol,
  enroule,
  ramenerLeGenouAuCoude,
  rouler,
  surLesCoudes,
} from './tronc';

const MONTER: Repetition = { aller: 1.3, retour: 1.9, enHaut: 0.3, enBas: 0.25 };

export const tendues = (degres: number): Jambe => {
  const [haut, devant] = [Math.sin(degres / EN_DEGRES), Math.cos(degres / EN_DEGRES)];
  const axe: Triplet = [0.04, haut, devant];
  return { cuisse: axe, tibia: axe, genou: [0, devant, -haut], pointe: [0, haut + 0.7, devant] };
};

export const brasLances = (degres: number): Bras => {
  const [haut, devant] = [Math.sin(degres / EN_DEGRES), Math.cos(degres / EN_DEGRES)];
  const axe: Triplet = [0.12, haut, devant];
  return { bras: axe, avant: [0, haut, devant], paume: [0, haut, devant] };
};

const LARGEUR_D_EPAULE = 0.263;
const BRAS_SEUL = 0.254;
const JAMBE_ENTIERE = 0.83;
const DEMI_BASSIN = 0.0937;
const COUDE_AU_SOL = 0.04;
const PAUME_AU_SOL = 0.045;
const BORD_DU_PIED = 0.055;
const HANCHE_EPAULE = 0.53;

// WHY: de la cheville à l'épaule, une seule droite. Le coude d'un côté et la tranche du pied de
// l'autre touchent le sol : cette double contrainte donne l'inclinaison du corps et la hauteur du
// bassin.
export const surLeFlanc = ({ mainAuSol = false, pieds = 0 } = {}): Pose => {
  const epauleBasse = mainAuSol ? PAUME_AU_SOL + BRAS_JUSQU_A_LA_PAUME : COUDE_AU_SOL + BRAS_SEUL;
  const bord = BORD_DU_PIED + pieds;
  const long = HANCHE_EPAULE + JAMBE_ENTIERE;
  const large = LARGEUR_D_EPAULE - DEMI_BASSIN;
  const pente = Math.asin((epauleBasse - bord) / Math.hypot(long, large)) + Math.atan2(large, long);
  const bassin = bord + JAMBE_ENTIERE * Math.sin(pente) + DEMI_BASSIN * Math.cos(pente);
  const axe: Triplet = [Math.cos(pente), -Math.sin(pente), 0];
  const jambe = (sens: 1 | -1, leger: number): Jambe => ({
    cuisse: [sens * axe[0], axe[1] - leger, 0],
    tibia: [sens * axe[0], axe[1] - leger, 0],
    genou: [0, 0, 1],
    pointe: [0, 0, 1],
  });
  return {
    bassin: [0, bassin, 0],
    roulis: 90 - pente * EN_DEGRES,
    tete: 0,
    bras: { bras: [0.1, 1, 0.02], avant: [0, 1, 0], paume: [0, 1, 0] },
    brasDroit: mainAuSol
      ? { bras: [0, -1, 0], avant: [0, -1, 0], paume: [0.3, 0, 1] }
      : { bras: [0, -1, 0], avant: [0, -0.02, 1], paume: [0, 0, 1] },
    jambe: jambe(1, 0.1),
    jambeDroite: jambe(-1, 0),
  };
};

const SUR_LE_DECLINE = installer(DECLINE, { pont: 2, omoplates: 0 });
export const PIEDS_CALES: Decor[] = dessiner(DECLINE);
export const enSeRelevantDuBanc = (
  part: number,
  buste: number,
  dos: number,
): Omit<Pose, 'bras'> => ({
  ...SUR_LE_DECLINE,
  haussement: 0,
  penche: melanger(SUR_LE_DECLINE.penche!, buste, Math.max(0, (part - 0.25) / 0.75)),
  dos: melanger(SUR_LE_DECLINE.dos!, dos, Math.min(1, part * 1.6)),
  tete: melanger(SUR_LE_DECLINE.tete!, 8, Math.min(1, part * 3)),
});

const PRISE_DU_RELEVE = 0.36;
const SUR_LA_POITRINE: Sagittal = [0.03, 0.2];
const DEBUT_DU_DEVELOPPE = 0.55;
const releverEtDevelopper = (part: number): Pose => {
  const appui = enSeRelevantDuBanc(Math.min(1, part / 0.75), -6, 2);
  const pousse = Math.max(0, (part - DEBUT_DU_DEVELOPPE) / (1 - DEBUT_DU_DEVELOPPE));
  const poitrine = surLeThorax(appui, SUR_LA_POITRINE);
  const epaule = lEpaule(appui, melanger(-0.6, 1, pousse));
  const zenith = epaule[2] + 0.02;
  const main: Triplet = [
    PRISE_DU_RELEVE,
    melanger(poitrine[0], hauteurBrasTendus(epaule, PRISE_DU_RELEVE, zenith), pousse),
    selon(pousse, poitrine[1], poitrine[1] + 0.08, zenith + 0.1, zenith),
  ];
  return {
    ...appui,
    tete: (appui.tete ?? 0) - 16 * Math.sin(Math.PI * pousse),
    bras: { main, coude: coudeSous(main, epaule, [0, 1, 0.05]), prise: PRONATION },
  };
};

const BARRES_PARALLELES = 1.18;
export const PARALLELES: Decor[] = [
  { type: 'paralleles', hauteur: BARRES_PARALLELES, z: 0, ecart: 0.6 },
];
export const enAppui = (tronc: Omit<Pose, 'bras' | 'bassin'>): Pose => {
  const corps = { ...tronc, haussement: -8, bassin: [0, 0, 0] as Triplet };
  const [large, haut, devant] = lEpaule(corps);
  const monte = hauteurBrasTendus([large, 0, 0], 0.31, 0);
  return {
    ...corps,
    bassin: [0, BARRES_PARALLELES + monte - haut, 0.01 - devant],
    bras: {
      main: [0.31, BARRES_PARALLELES, 0.01],
      coude: [0.35, 0.3, -1],
      prise: POUCES_DEVANT,
    },
  };
};
const monterLesGenoux = (part: number): Pose =>
  enAppui({
    penche: melanger(2, -14, part),
    dos: melanger(0, 20, part),
    tete: 4,
    jambe: {
      cuisse: [0.05, selon(part, -1, -0.65, 0, 0.45), selon(part, 0.05, 0.75, 1, 1)],
      tibia: [0, -1, selon(part, -0.05, -0.35, -0.15, 0.04)],
    },
  });

const SUR_LE_BORD_DU_BANC = 0.435;
const assisEnEquilibre = (part: number): Pose => {
  const penche = melanger(-40, -16, part);
  return {
    bassin: [0, assisA(SUR_LE_BORD_DU_BANC, penche), 0],
    penche,
    dos: melanger(10, 18, part),
    tete: 10,
    bras: { main: [0.21, 0.5, -0.2], coude: [0.4, 0.2, -1], prise: POUCES_DEVANT },
    jambe: {
      cuisse: melangerLesAxes([0.04, 0.05, 1], [0.05, 0.9, 0.7], part),
      tibia: melangerLesAxes([0, 0.05, 1], [0, -0.45, 0.9], part),
    },
  };
};

const COTE_CHARGE: Bras = { bras: [0.12, -1, 0.02], avant: [0.05, -1, 0.06], prise: [0, 0, 1] };
export const MAIN_A_LA_TEMPE = mainOuverteSurLeBuste([0.22, 1.65, 0.02], [1, -0.3, -0.1], 25);
export const LARGEUR_DES_PIEDS = surLesPieds({ ecart: 0.17, ouverture: 10, tibia: 3, cuisse: 4 });

export const ABDOS = differer({
  plancheLaterale: () => ({ azimut: 25, cles: [{ duree: 1, pose: surLeFlanc() }] }),
  gainageCreux: () => ({
    azimut: 62,
    cles: [
      {
        duree: 1,
        pose: auSol({ penche: -84, dos: 26, tete: 6, bras: brasLances(158), jambe: tendues(13) }),
      },
    ],
  }),
  couteau: () => ({
    azimut: 62,
    cles: repeter(
      (part) =>
        auSol({
          ...enroule(part, -48, selon(part, 0, 28, 24)),
          bras: brasLances(melanger(176, 14, part)),
          jambe: tendues(melanger(4, 50, part)),
        }),
      { ...MONTER, aller: 1.1 },
    ),
  }),
  crunchGroupe: () => ({
    azimut: 62,
    cles: repeter(
      (part) =>
        auSol({
          ...enroule(part, -58, 38),
          bras: brasLances(melanger(176, 10, part)),
          jambe: {
            cuisse: melangerLesAxes([0.04, 0.08, 1], [0.06, 1, 0.45], part),
            tibia: melangerLesAxes([0, 0.08, 1], [0, -0.3, 1], part),
          },
        }),
      { ...MONTER, aller: 1.1 },
    ),
  }),
  touchesDeTalons: () => ({
    azimut: 30,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 0.8,
      pause: 0.15,
      pose: auSol({
        penche: -82,
        dos: 30,
        tete: 8,
        flanc: cote * 24,
        bras: { bras: [0.35, -0.12, 1], avant: [0.15, -0.1, 1], paume: [0, -0.1, 1] },
        jambe: GENOUX_PLIES,
      }),
    })),
  }),
  jambesAuBanc: () => ({
    azimut: 62,
    decor: [{ type: 'banc', de: [0, 0.4, 0.14], a: [0, 0.4, -0.62] }],
    cles: repeter(assisEnEquilibre, MONTER),
  }),
  crunchDecline: () => ({
    azimut: 62,
    decor: PIEDS_CALES,
    cles: repeter((part) => ({ ...enSeRelevantDuBanc(part, -98, 40), bras: MAINS_AUX_TEMPES }), {
      ...MONTER,
      aller: 1,
      enHaut: 0.5,
    }),
  }),
  releveDecline: () => ({
    azimut: 62,
    decor: PIEDS_CALES,
    cles: repeter(
      (part) => ({
        ...enSeRelevantDuBanc(part, -20, selon(part, 0, 34, 34, 24)),
        bras: MAINS_AUX_TEMPES,
      }),
      { ...MONTER, aller: 1.5, retour: 2.1, paliers: 7 },
    ),
  }),
  releveDeveloppe: () => ({
    porte: 'mains',
    azimut: 62,
    decor: PIEDS_CALES,
    cles: repeter(releverEtDevelopper, { aller: 2, retour: 2.3, enHaut: 0.35, paliers: 9 }),
  }),
  hanchesHautes: () => ({
    azimut: 60,
    cles: repeter((part) => surLesCoudes(melanger(-16, 12, part), 0.09), {
      aller: 1,
      retour: 1.4,
      enHaut: 0.35,
    }),
  }),
  plancheAraignee: () => ({
    azimut: 48,
    cles: alterner({
      neutre: EN_APPUI_BRAS_TENDUS,
      chemin: ramenerLeGenouAuCoude,
      aller: 0.6,
      retour: 0.6,
      tenue: 0.25,
      repos: 0.05,
    }),
  }),
  genouxAuxBarres: () => ({
    azimut: 60,
    decor: PARALLELES,
    cles: repeter(monterLesGenoux, { ...MONTER, aller: 1.1 }),
  }),
  equerre: () => ({
    azimut: 60,
    decor: PARALLELES,
    cles: [{ duree: 1, pose: enAppui({ penche: -10, dos: 12, tete: 4, jambe: tendues(3) }) }],
  }),
  flexionUnCote: () => ({
    porte: 'mains',
    azimut: 28,
    ancre: [1.0, 0.12, 0],
    ancreUnique: true,
    cles: repeter(
      (part) => ({
        ...LARGEUR_DES_PIEDS,
        flanc: melanger(-30, 12, part),
        bras: COTE_CHARGE,
        brasDroit: MAIN_A_LA_TEMPE,
      }),
      { aller: 1.3, retour: 1.7, paliers: 3 },
    ),
  }),
  flexionLateraleBarre: () => ({
    porte: 'dos',
    azimut: 12,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 1.5,
      pause: 0.2,
      pose: { ...LARGEUR_DES_PIEDS, flanc: cote * 26, bras: BARRE_SUR_LE_DOS },
    })),
  }),
  rotationAssiseBarre: () => ({
    porte: 'dos',
    azimut: 25,
    decor: [TABOURET],
    cles: ([1, -1] as const).map((cote) => ({
      duree: 1.4,
      pause: 0.2,
      pose: assis({ torsion: cote * 40, bras: BARRE_SUR_LE_DOS }),
    })),
  }),
  rouleauBarre: () => ({
    porte: 'mains',
    azimut: 64,
    cles: repeter(rouler(0.25, 0.225), ROULER),
  }),
});
