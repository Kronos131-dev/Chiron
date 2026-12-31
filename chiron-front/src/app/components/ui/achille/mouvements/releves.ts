import type { ReleveDeLaTraction } from '../a-la-barre';
import { type ReleveDeLEcarte, type ReleveDuDeveloppe, TETE_D_HALTERE } from '../developper';
import {
  BAS_DES_PECTORAUX,
  type Endroit,
  MILIEU_DES_PECTORAUX,
  type ReleveDeLaBarre,
} from '../developper-la-barre';
import type { ReleveDuCorps } from '../sur-le-banc';
import { POIGNET_SOUS_LA_CHARGE, VERROUILLE } from './membres';

export type Lecture =
  | 'hautDuDos'
  | 'cuisse'
  | 'tibia'
  | 'ouvertureDuBras'
  | 'flexionDuCoude'
  | 'elevationDuBras'
  | 'planDuBras'
  | 'ligneDuBuste'
  | 'avantBrasDeProfil'
  | 'avantBrasDeFace'
  | 'leveeDuBras';
export type Plage = [auMoins: number, auPlus: number];
export type Phase = 'depart' | 'milieu' | 'fin';

// WHY: ce qu'un athlète montre à trois moments de la montée, en degrés, tel que lu dans les sources et validé
// sur la page « Planches de référence ». Les solveurs partent de ces angles ; les tests y ramènent la statue.
// `pente` est celle du dossier et `poussee` la direction de la charge, toutes deux depuis l'horizontale :
// les angles du bras se lisent dans le repère du dossier, ceux de l'avant-bras autour de la charge.
export interface Releve {
  lectures: Partial<Record<Lecture, Partial<Record<Phase, Plage>>>>;
  priseEnCarrures?: Plage;
  pente?: number;
  poussee?: number;
  sources: string[];
}

const toutDuLong = (plage: Plage): Record<Phase, Plage> => ({
  depart: plage,
  milieu: plage,
  fin: plage,
});

const PRISE_DU_COUCHE: Plage = [1.4, 1.5];
const COUDE_EN_BAS: Plage = [103, 125];

// WHY: omoplates serrées à fond, la clavicule recule de 9° et l'omoplate de 6° de plus (Peeters 2023). Ici
// un seul os porte l'épaule, d'une longueur propre à chaque statue : c'est donc le recul qui compte, quatre
// centimètres, et non l'angle.
const PONTAGE_MARQUE: ReleveDuCorps = {
  inclinaisonDuHautDuDos: 22.5,
  extensionThoracique: 17,
  extensionLombaireAuPlus: 31,
  reculDesEpaules: 0.041,
  omoplatesBasses: 4,
  tibia: 22,
  ecartDesPieds: 1.1,
};

// WHY: quinze degrés, c'est la pente que prend le haut du dos d'Atalante quand elle s'allonge sans cambrer
// davantage que debout, et la plus petite qui pose à la fois la tête et la nuque d'Achille, plus épais.
const CREUX_NATUREL: ReleveDuCorps = { ...PONTAGE_MARQUE, inclinaisonDuHautDuDos: 15, tibia: 10 };
const SUR_LE_BANC_INCLINE: ReleveDuCorps = { ...CREUX_NATUREL, tibia: 3 };

// WHY: contre un dossier presque droit, la tête ne repose sur rien. Le dos n'a donc plus à se cambrer pour
// elle : il garde la courbe qu'il a debout, poitrine ouverte.
const ASSIS_CONTRE_LE_DOSSIER: ReleveDuCorps = {
  ...SUR_LE_BANC_INCLINE,
  inclinaisonDuHautDuDos: 0,
};

export const COUCHE_A_PONTAGE_MARQUE: ReleveDeLaBarre = {
  corps: PONTAGE_MARQUE,
  touche: BAS_DES_PECTORAUX,
  trajet: 'versLEpaule',
  priseEnCarrures: PRISE_DU_COUCHE,
  coudeEnBasAuPlus: COUDE_EN_BAS[1],
  ouverture: [48, 68, 75],
  verrou: VERROUILLE.verrou!,
  poignet: POIGNET_SOUS_LA_CHARGE,
};

// WHY: « le haut des pectoraux » va de la clavicule au-dessus du mamelon. Posée sur le bord supérieur, la
// barre arrive à l'aplomb de l'épaule : les coudes d'Atalante tombaient 44° derrière le dos, pliés à 150°,
// au bout de leur course. Trois centimètres plus bas, l'avant-bras reste vertical et l'épaule recule moins.
const HAUT_DES_PECTORAUX: Endroit = {
  du: 'hautDesPectoraux',
  vers: 'milieuDesPectoraux',
  part: 0.3,
};

const BARRE_GUIDEE = {
  trajet: 'vertical',
  priseEnCarrures: [1.5, 1.5],
  coudeEnBasAuPlus: COUDE_EN_BAS[1],
  verrou: VERROUILLE.verrou!,
  poignet: POIGNET_SOUS_LA_CHARGE,
} satisfies Partial<ReleveDeLaBarre>;

export const INCLINE_GUIDE: ReleveDeLaBarre = {
  ...BARRE_GUIDEE,
  corps: SUR_LE_BANC_INCLINE,
  touche: HAUT_DES_PECTORAUX,
  ouverture: [45, 45, 45],
};

// WHY: tête en bas, le bas de la poitrine recule vers les épaules. À 50° d'ouverture, le coude restait
// 13 cm trop loin vers les pieds ; à 65°, toujours dans la plage relevée, il revient sous la barre.
export const DECLINE_GUIDE: ReleveDeLaBarre = {
  ...BARRE_GUIDEE,
  corps: CREUX_NATUREL,
  touche: BAS_DES_PECTORAUX,
  ouverture: [65, 65, 65],
};

const CHARGE_LIBRE = {
  poussee: 90,
  verrou: VERROUILLE.verrou!,
  poignet: POIGNET_SOUS_LA_CHARGE,
} satisfies Partial<ReleveDuDeveloppe>;

export const COUCHE_AUX_HALTERES: ReleveDuDeveloppe = {
  ...CHARGE_LIBRE,
  corps: CREUX_NATUREL,
  ouverture: 48,
  hauteurDesMains: MILIEU_DES_PECTORAUX,
  avantBrasRentre: 10,
};

export const INCLINE_AUX_HALTERES: ReleveDuDeveloppe = {
  ...CHARGE_LIBRE,
  corps: SUR_LE_BANC_INCLINE,
  ouverture: 45,
  hauteurDesMains: HAUT_DES_PECTORAUX,
  avantBrasRentre: 10,
};

export const MACHINE_ASSISE: ReleveDuDeveloppe = {
  ...CHARGE_LIBRE,
  corps: ASSIS_CONTRE_LE_DOSSIER,
  ouverture: 65,
  poussee: 0,
  hauteurDesMains: MILIEU_DES_PECTORAUX,
};

export const MACHINE_INCLINEE: ReleveDuDeveloppe = {
  ...MACHINE_ASSISE,
  ouverture: 60,
  poussee: 40,
  hauteurDesMains: HAUT_DES_PECTORAUX,
};

export const MACHINE_COUCHEE: ReleveDuDeveloppe = {
  ...CHARGE_LIBRE,
  corps: CREUX_NATUREL,
  ouverture: 48,
  hauteurDesMains: BAS_DES_PECTORAUX,
};

const COUDE_DE_L_ECARTE = 15;
const UN_POING = 0.045;

export const ECARTE_AUX_HALTERES: ReleveDeLEcarte = {
  corps: CREUX_NATUREL,
  coude: COUDE_DE_L_ECARTE,
  jourEntreLesCharges: 0.01,
  demiCharge: TETE_D_HALTERE.rayon,
};

export const ECARTE_A_LA_POULIE: ReleveDeLEcarte = {
  ...ECARTE_AUX_HALTERES,
  corps: SUR_LE_BANC_INCLINE,
  demiCharge: UN_POING,
};

export const ECARTE_A_LA_MACHINE: ReleveDeLEcarte = {
  ...ECARTE_A_LA_POULIE,
  corps: ASSIS_CONTRE_LE_DOSSIER,
};

export const TRACTION_EN_PRONATION: ReleveDeLaTraction = {
  elevation: [126, 110, 94, 78, 64, 52, 41, 34, 32, 32],
  plan: [68.7, 69.7, 69.9, 68.9, 66.7, 60.6, 47.5, 24, -1.7, -18.7],
  omoplateVersLeHaut: [50, 47, 43, 37, 33, 29, 25, 23, 20, 19],
  omoplateVersLAvant: [49, 45, 43, 41, 39.5, 37.5, 35, 32, 29, 26],
  buste: [15, 24],
  bassin: [5, 12],
  regardVersLeHaut: [0, 25],
  couVersLAvantEnHaut: 15,
  priseEnCarrures: 1.1,
  flexionSuspendu: 6,
};

export const RELEVE_DU_COUCHE: Releve = {
  lectures: {
    hautDuDos: toutDuLong([21, 24]),
    cuisse: toutDuLong([-26, -12]),
    tibia: toutDuLong([20, 24]),
    ouvertureDuBras: { depart: [47, 53], milieu: [57, 70], fin: [67, 80] },
    flexionDuCoude: { depart: COUDE_EN_BAS, milieu: [78, 95], fin: [0, 6] },
  },
  priseEnCarrures: PRISE_DU_COUCHE,
  sources: [
    'https://www.irishpowerliftingfederation.com/wp-content/uploads/2026/03/2026-IPF-Technical-Rulebook-effective-01-March-2026-v3.pdf',
    'https://www.strongerbyscience.com/how-to-bench/',
    'https://doi.org/10.3389/fspor.2020.637066',
    'https://doi.org/10.3390/ijerph192114238',
    'https://doi.org/10.3390/sports10010006',
    'https://doi.org/10.3389/fphys.2024.1393235',
    'https://doi.org/10.1519/JSC.0000000000004778',
    'https://doi.org/10.1016/j.jseint.2022.09.014',
    'https://doi.org/10.1007/s00586-013-3088-7',
  ],
};

export const RELEVE_DE_LA_TRACTION: Releve = {
  lectures: {
    ligneDuBuste: { depart: [15, 15], milieu: [15, 24], fin: [24, 24] },
    flexionDuCoude: { depart: [0, 6] },
    elevationDuBras: { fin: [32, 32] },
    planDuBras: { fin: [-18.7, -18.7] },
  },
  priseEnCarrures: [1.1, 1.1],
  sources: [
    'https://doi.org/10.1016/j.jsams.2015.08.002',
    'https://streetlifting.pro/legacy/uploads/isf-documents/isf-technical-rules-v6-1-en.pdf',
    'https://worldpullup.org/wp/technical-and-competition-rules/',
    'https://www.nasm.org/resource-center/exercise-library/pull-up',
  ],
};

const EXRX = 'https://exrx.net/WeightExercises/';
const STRENGTHLOG = 'https://www.strengthlog.com/';
const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/';
const NASM_COUDES =
  'https://www.nasm.org/resource-center/blog/recovery/bench-press-elbow-pain-how-trainers-should-assess-and-adjust';
const RODRIGUEZ_RIDAO = 'https://doi.org/10.3390/ijerph17197339';
const CORATELLA = 'https://doi.org/10.1080/17461391.2019.1655101';
const LAUVER = 'https://doi.org/10.1080/17461391.2015.1022605';
const BERGQUIST = 'https://doi.org/10.1515/hukin-2017-0137';
const SOLSTAD = 'https://pubmed.ncbi.nlm.nih.gov/33239937/';
const LIFE_FITNESS_COUCHE =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-horizontal-bench-press';

const SOUS_LA_BARRE: Plage = [0, 14];
const SOUS_LA_MAIN: Plage = [0, 0];
const REGLEE_SUR_LA_POITRINE: Plage = [-14, 14];
const BRAS_TENDUS: Plage = [0, 6];
const COUDES_DU_COUCHE: Plage = [45, 50];
const PRISE_DE_LA_BARRE_GUIDEE: Plage = [1.5, 1.5];

const aLaBarreGuidee = (pente: number, coudes: Plage, sources: string[]): Releve => ({
  lectures: {
    ouvertureDuBras: { depart: coudes },
    avantBrasDeProfil: { depart: SOUS_LA_BARRE },
    flexionDuCoude: { fin: BRAS_TENDUS },
  },
  priseEnCarrures: PRISE_DE_LA_BARRE_GUIDEE,
  pente,
  sources,
});

const enPoussant = (
  { pente, poussee = 90, rentre = 0 }: { pente: number; poussee?: number; rentre?: number },
  coudes: Plage,
  sources: string[],
): Releve => ({
  lectures: {
    ouvertureDuBras: { depart: coudes },
    avantBrasDeProfil: {
      depart: rentre ? SOUS_LA_MAIN : REGLEE_SUR_LA_POITRINE,
      fin: SOUS_LA_MAIN,
    },
    avantBrasDeFace: { depart: [rentre, rentre], fin: [0, 0] },
    flexionDuCoude: { fin: BRAS_TENDUS },
  },
  pente,
  poussee,
  sources,
});

const enOuvrant = (pente: number, sources: string[]): Releve => ({
  lectures: {
    flexionDuCoude: toutDuLong([COUDE_DE_L_ECARTE, COUDE_DE_L_ECARTE]),
    ouvertureDuBras: { depart: [90, 90] },
    leveeDuBras: { depart: [0, 0] },
  },
  pente,
  sources,
});

export const PENTE_DU_DOSSIER_DROIT = 78;

export const RELEVES_DES_DEVELOPPES = {
  developpeCoucheHalteres: enPoussant({ pente: 0, rentre: 10 }, COUDES_DU_COUCHE, [
    SOLSTAD,
    NASM_COUDES,
    `${ACE}19/chest-press/`,
    `${EXRX}PectoralSternal/DBBenchPress`,
    `${STRENGTHLOG}dumbbell-chest-press/`,
  ]),
  developpeInclineHalteres: enPoussant(
    { pente: 30, rentre: 10 },
    [45, 45],
    [
      RODRIGUEZ_RIDAO,
      `${ACE}25/incline-chest-press/`,
      `${EXRX}PectoralClavicular/DBInclineBenchPress`,
      `${STRENGTHLOG}dumbbell-incline-press/`,
    ],
  ),
  developpeInclineGuide: aLaBarreGuidee(
    30,
    [45, 45],
    [
      RODRIGUEZ_RIDAO,
      `${EXRX}PectoralClavicular/SMInclineBenchPress`,
      `${STRENGTHLOG}smith-machine-incline-bench-press/`,
      'https://fitnessvolt.com/smith-machine-incline-bench-press/',
    ],
  ),
  developpeDeclineGuide: aLaBarreGuidee(
    -15,
    [45, 70],
    [
      LAUVER,
      CORATELLA,
      NASM_COUDES,
      `${EXRX}PectoralSternal/SMDeclineBenchPress`,
      `${STRENGTHLOG}decline-bench-press/`,
    ],
  ),
  developpeMachine: enPoussant(
    { pente: PENTE_DU_DOSSIER_DROIT, poussee: 0 },
    [60, 65],
    [
      `${ACE}188/seated-chest-press/`,
      `${EXRX}PectoralSternal/LVChestPress`,
      `${STRENGTHLOG}machine-chest-press/`,
      NASM_COUDES,
    ],
  ),
  developpeMachineIncline: enPoussant(
    { pente: PENTE_DU_DOSSIER_DROIT, poussee: 40 },
    [60, 60],
    [`${EXRX}PectoralClavicular/LVInclineChestPress`, NASM_COUDES],
  ),
  developpeMachineCouche: enPoussant({ pente: 5 }, COUDES_DU_COUCHE, [
    `${EXRX}PectoralSternal/LVBenchPress`,
    LIFE_FITNESS_COUCHE,
    NASM_COUDES,
  ]),
  ecarteCouche: enOuvrant(0, [
    BERGQUIST,
    SOLSTAD,
    `${ACE}21/lying-chest-fly/`,
    `${EXRX}PectoralSternal/DBFly`,
    `${STRENGTHLOG}dumbbell-chest-fly/`,
  ]),
  ecarteIncline: enOuvrant(30, [
    `${EXRX}PectoralClavicular/CBInclineFly`,
    'https://fitnessvolt.com/24546/incline-cable-fly/',
    BERGQUIST,
  ]),
  ecarteMachine: enOuvrant(PENTE_DU_DOSSIER_DROIT, [
    `${EXRX}PectoralSternal/LVSeatedFly`,
    `${STRENGTHLOG}pec-deck/`,
    'https://barbend.com/chest-flye-machine/',
  ]),
} satisfies Record<string, Releve>;
