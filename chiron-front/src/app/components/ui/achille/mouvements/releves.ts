import type { ReleveDeLaTraction } from '../a-la-barre';
import { TETE_D_HALTERE } from '../accessoires';
import type { ReleveDeLEcarte, ReleveDuDeveloppe } from '../developper';
import {
  BAS_DES_PECTORAUX,
  type Endroit,
  MILIEU_DES_PECTORAUX,
  type ReleveDeLaBarre,
} from '../developper-la-barre';
import type {
  ReleveDeLElevation,
  ReleveDeLOiseau,
  ReleveDuDeveloppeAssis,
} from '../lever-les-bras';
import type { ReleveDuCorps } from '../sur-le-banc';
import type { ReleveDuTirage } from '../tirer';
import {
  PAUMES_FACE_A_FACE,
  POIGNET_SOUS_LA_CHARGE,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  VERROUILLE,
} from './membres';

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
  | 'leveeDuBras'
  | 'brasSurLHorizon'
  | 'ouvertureLeLongDuBuste'
  | 'hauteurDuBras'
  | 'devantLesEpaules'
  | 'avantBrasSurLHorizon'
  | 'regard'
  | 'brasDeProfil'
  | 'avantBrasVuDeDessus';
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

export const toutDuLong = (plage: Plage): Record<Phase, Plage> => ({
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

// WHY: 1, 1,4 et 1,7 fois la largeur des épaules sont les trois prises mesurées par Larsen (2021). Plus la
// prise est large, plus le coude s'éloigne du buste ; serrée, il reste près du corps.
const PRISE_LARGE: Plage = [1.7, 1.7];
const PRISE_SERREE: Plage = [1, 1];
const COUDES_ECARTES: ReleveDeLaBarre['ouverture'] = [65, 72, 75];
const COUDES_PRES_DU_CORPS: ReleveDeLaBarre['ouverture'] = [30, 35, 40];

export const COUCHE_PRISE_LARGE: ReleveDeLaBarre = {
  ...COUCHE_A_PONTAGE_MARQUE,
  priseEnCarrures: PRISE_LARGE,
  ouverture: COUDES_ECARTES,
};

export const COUCHE_PRISE_SERREE: ReleveDeLaBarre = {
  ...COUCHE_A_PONTAGE_MARQUE,
  priseEnCarrures: PRISE_SERREE,
  ouverture: COUDES_PRES_DU_CORPS,
};

export const COUCHE_EN_SUPINATION: ReleveDeLaBarre = {
  ...COUCHE_PRISE_SERREE,
  priseEnCarrures: [1.1, 1.1],
  prise: SUPINATION,
};

export const COUCHE_GUIDE: ReleveDeLaBarre = { ...DECLINE_GUIDE, ouverture: [60, 60, 60] };

export const COUCHE_GUIDE_SERRE: ReleveDeLaBarre = {
  ...COUCHE_GUIDE,
  priseEnCarrures: PRISE_SERREE,
  ouverture: COUDES_PRES_DU_CORPS,
};

export const DECLINE_A_LA_BARRE: ReleveDeLaBarre = { ...DECLINE_GUIDE, trajet: 'versLEpaule' };

export const DECLINE_PRISE_LARGE: ReleveDeLaBarre = {
  ...DECLINE_A_LA_BARRE,
  priseEnCarrures: PRISE_LARGE,
  ouverture: COUDES_ECARTES,
};

export const INCLINE_A_LA_BARRE: ReleveDeLaBarre = { ...INCLINE_GUIDE, trajet: 'versLEpaule' };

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

// WHY: tiré jusqu'à la poitrine, l'omoplate tourne de 15° vers l'arrière depuis sa place debout (Prinold et
// Bull 2016). Les deux tiers passent par la clavicule : l'épaule recule de deux centimètres et demi.
const OMOPLATES_DU_TIRAGE = 0.026;

// WHY: « le haut de la poitrine » s'arrête aux clavicules. Plus bas, l'avant-bras se couche et les coudes
// d'Atalante passent derrière son dos ; à mi-chemin des deux, ils restent le long du buste.
const SOUS_LES_CLAVICULES: Endroit = { du: 'hautDesPectoraux', vers: 'clavicules', part: 0.5 };

// WHY: aucune étude ne chiffre l'inclinaison du buste au tirage à la poulie. Quinze degrés, fixes, c'est ce
// que montrent les athlètes filmés par Padovan 2024 et ce que les guides appellent « à peine en arrière ».
const SOUS_LA_POULIE = {
  buste: 15,
  poitrineOuverte: 6,
  regardVersLeHaut: [35, 0],
  avanceeDesEpaules: 0,
  reculDesEpaules: OMOPLATES_DU_TIRAGE,
  brasAuDepart: 'versLaPoulie',
  flexionAuDepart: 5,
  arrivee: { type: 'contact', endroit: SOUS_LES_CLAVICULES },
  coudes: 'sousLaCharge',
} satisfies Partial<ReleveDuTirage>;

export const POULIE_LARGE: ReleveDuTirage = {
  ...SOUS_LA_POULIE,
  prise: { largeur: { carrures: 1.5 }, pouce: PRONATION },
  accessoire: 'barre',
  pliAuDepart: 60,
};

export const POULIE_NEUTRE: ReleveDuTirage = {
  ...SOUS_LA_POULIE,
  prise: { largeur: { carrures: 1 }, pouce: PAUMES_FACE_A_FACE },
  accessoire: 'poignees',
  pliAuDepart: 20,
};

const ENTRE_LES_POIGNEES_DU_TRIANGLE = 0.075;

export const POULIE_TRIANGLE: ReleveDuTirage = {
  ...POULIE_NEUTRE,
  prise: { largeur: { ecart: ENTRE_LES_POIGNEES_DU_TRIANGLE }, pouce: PAUMES_FACE_A_FACE },
  accessoire: 'triangle',
  arrivee: { type: 'contact', endroit: HAUT_DES_PECTORAUX },
};

const DERRIERE_LE_DOS = 0.13;
const LE_LONG_DU_BUSTE = 0.02;
const JUSTE_DERRIERE_LES_EPAULES = 0.06;

const AUX_LEVIERS = {
  buste: 0,
  poitrineOuverte: 6,
  regardVersLeHaut: [0, 0],
  avanceeDesEpaules: 0,
  reculDesEpaules: OMOPLATES_DU_TIRAGE,
  flexionAuDepart: 5,
  accessoire: 'leviers',
  coudes: 'sousLaCharge',
  pliAuDepart: 45,
} satisfies Partial<ReleveDuTirage>;

export const ROWING_HAUT: ReleveDuTirage = {
  ...AUX_LEVIERS,
  brasAuDepart: 40,
  prise: { largeur: { carrures: 1.2 }, pouce: PRONATION },
  arrivee: { type: 'coudeDerriere', endroit: MILIEU_DES_PECTORAUX, recul: DERRIERE_LE_DOS },
};

export const TIRAGE_DEVANT: ReleveDuTirage = {
  ...AUX_LEVIERS,
  brasAuDepart: 70,
  prise: { largeur: { carrures: 1 }, pouce: SUPINATION },
  arrivee: { type: 'coudeDerriere', endroit: SOUS_LES_CLAVICULES, recul: LE_LONG_DU_BUSTE },
  pliAuDepart: 10,
};

export const TIRAGE_CLASSIQUE: ReleveDuTirage = {
  ...AUX_LEVIERS,
  buste: SOUS_LA_POULIE.buste,
  regardVersLeHaut: [35, 0],
  brasAuDepart: 70,
  prise: { largeur: { carrures: 1.2 }, pouce: PRONATION },
  arrivee: { type: 'coudeDerriere', endroit: SOUS_LES_CLAVICULES, recul: LE_LONG_DU_BUSTE },
};

export const TIRAGE_ADOSSE: ReleveDuTirage = {
  ...AUX_LEVIERS,
  buste: 7,
  brasAuDepart: 82,
  prise: { largeur: { carrures: 1.5 }, pouce: PRONATION },
  arrivee: { type: 'presDeLEpaule', plusBas: 0, devant: 0.14 },
  pliAuDepart: 60,
};

// WHY: au rowing, l'épaule s'étire vers la charge de trois centimètres, puis recule de quatre : les deux
// bouts de ce qu'une omoplate parcourt sur la cage (Ludewig 2009, Peeters 2023).
const EPAULES_ETIREES = 0.03;

const EN_RAMANT = {
  ...AUX_LEVIERS,
  avanceeDesEpaules: EPAULES_ETIREES,
  reculDesEpaules: PONTAGE_MARQUE.reculDesEpaules,
} satisfies Partial<ReleveDuTirage>;

const LE_VENTRE: Endroit = { du: 'nombril', vers: 'basDesPectoraux', part: 0.1 };
const LA_TAILLE: Endroit = { du: 'nombril', vers: 'basDesPectoraux', part: 0.2 };
const BAS_DES_COTES: Endroit = { du: 'nombril', vers: 'basDesPectoraux', part: 0.6 };

export const ROWING_ASSIS_A_LA_POULIE: ReleveDuTirage = {
  ...EN_RAMANT,
  brasAuDepart: 'versLaPoulie',
  prise: { largeur: { ecart: ENTRE_LES_POIGNEES_DU_TRIANGLE }, pouce: POUCES_EN_HAUT },
  accessoire: 'triangle',
  arrivee: { type: 'contact', endroit: LE_VENTRE },
  coudes: 8,
  pliAuDepart: 20,
};

export const ROWING_NEUTRE: ReleveDuTirage = {
  ...EN_RAMANT,
  brasAuDepart: -8,
  prise: { largeur: { carrures: 1.15 }, pouce: POUCES_EN_HAUT },
  arrivee: { type: 'coudeDerriere', endroit: BAS_DES_PECTORAUX, recul: DERRIERE_LE_DOS },
  coudes: 15,
  pliAuDepart: 20,
};

export const ROWING_BAS: ReleveDuTirage = {
  ...EN_RAMANT,
  brasAuDepart: -30,
  prise: { largeur: { carrures: 1.2 }, pouce: PRONATION },
  arrivee: { type: 'coudeDerriere', endroit: LA_TAILLE, recul: DERRIERE_LE_DOS },
  coudes: 25,
};

export const ROWING_YATES: ReleveDuTirage = {
  ...EN_RAMANT,
  brasAuDepart: -6,
  prise: { largeur: { carrures: 1 }, pouce: SUPINATION },
  arrivee: { type: 'coudeDerriere', endroit: BAS_DES_COTES, recul: DERRIERE_LE_DOS },
  coudes: 15,
  pliAuDepart: 10,
};

export const ROWING_LARGE: ReleveDuTirage = {
  ...EN_RAMANT,
  brasAuDepart: 0,
  prise: { largeur: { carrures: 1.6 }, pouce: PRONATION },
  arrivee: {
    type: 'coudeDerriere',
    endroit: MILIEU_DES_PECTORAUX,
    recul: JUSTE_DERRIERE_LES_EPAULES,
  },
  coudes: 75,
  pliAuDepart: 75,
};

export const TBAR_ALLONGE: ReleveDuTirage = {
  ...EN_RAMANT,
  buste: -45,
  poitrineOuverte: 8,
  regardVersLeHaut: [-45, -45],
  brasAuDepart: -80,
  prise: { largeur: { carrures: 1.2 }, pouce: PRONATION },
  arrivee: { type: 'surLArc', recul: DERRIERE_LE_DOS },
  coudes: 40,
};

export const ROWING_AUX_HALTERES: ReleveDuTirage = {
  ...EN_RAMANT,
  buste: -70,
  poitrineOuverte: 0,
  regardVersLeHaut: [-55, -55],
  brasAuDepart: -90,
  prise: { largeur: { carrures: 1 }, pouce: POUCES_DEVANT },
  accessoire: 'halteres',
  arrivee: { type: 'leLongDuCorps', recul: DERRIERE_LE_DOS },
  pliAuDepart: 10,
};

// WHY: sous une charge au-dessus de la tête, l'omoplate doit tourner librement. Elle n'est donc pas serrée
// en arrière comme au développé couché : l'épaule part basse, à sa place debout. Le dos aussi garde sa
// courbe de tous les jours, sans rien accentuer.
export const DOS_AU_DOSSIER: ReleveDuCorps = {
  ...ASSIS_CONTRE_LE_DOSSIER,
  extensionThoracique: 0,
  reculDesEpaules: 0,
};

export const POITRINE_OUVERTE = PONTAGE_MARQUE.extensionThoracique;

const COUDES_DEVANT_AU_DEVELOPPE = 30;
const DEVANT_LA_LIGNE_DES_EPAULES = 20;
const COUDE_A_PEINE_PLIE = 15;

export const DEVELOPPE_ASSIS: ReleveDuDeveloppeAssis = {
  corps: DOS_AU_DOSSIER,
  poitrineOuverte: POITRINE_OUVERTE,
  coudesDevant: COUDES_DEVANT_AU_DEVELOPPE,
  brasSousLHorizon: 50,
  flexionALaFin: 5,
  brasDevantLaVerticaleALaFin: 7,
  poignet: POIGNET_SOUS_LA_CHARGE,
};

// WHY: coude plié de 15°, un bras à la verticale mettrait l'haltère devant la cuisse. L'athlète debout a le
// coude un peu derrière lui : la charge pend alors à l'aplomb de l'épaule, le long du corps.
export const ELEVATION_AUX_HALTERES: ReleveDeLElevation = {
  coude: COUDE_A_PEINE_PLIE,
  brasEnAvantAuDepart: -8,
  brasDevantALaFin: DEVANT_LA_LIGNE_DES_EPAULES,
  charge: 'halteres',
};

// WHY: dossier à 15°, un bras le long du buste et un avant-bras horizontal font un angle de 75°, pas de 90.
// Le coude et l'avant-bras tiennent leur relevé à cinq degrés près, du départ à la fin : c'est le partage retenu.
export const ELEVATION_A_LA_MACHINE: ReleveDeLElevation = {
  coude: 85.2,
  brasEnAvantAuDepart: 8,
  brasDevantALaFin: DEVANT_LA_LIGNE_DES_EPAULES,
  charge: 'coussins',
};

export const OISEAU_A_LA_POULIE: ReleveDeLOiseau = {
  coude: COUDE_A_PEINE_PLIE,
  mainsAuDepart: 'jointes',
  brasDevantALaFin: 0,
  avanceeDesEpaules: EPAULES_ETIREES,
  reculDesEpaules: OMOPLATES_DU_TIRAGE,
};

export const OISEAU_A_LA_MACHINE: ReleveDeLOiseau = {
  ...OISEAU_A_LA_POULIE,
  mainsAuDepart: 'paralleles',
  brasDevantALaFin: -5,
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

export const EXRX = 'https://exrx.net/WeightExercises/';
export const STRENGTHLOG = 'https://www.strengthlog.com/';
export const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/';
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

interface AngleDuTirage {
  buste: Plage;
  brasAuDepart?: Plage;
  brasALaFin?: Plage;
  coudesALaFin?: Plage;
  regard: { depart: Plage; fin: Plage };
  priseEnCarrures?: Plage;
}

const TENDU: Plage = [0, 10];
const PRES_DU_CORPS: Plage = [0, 30];
const DROIT_DEVANT = { depart: [0, 0] as Plage, fin: [0, 0] as Plage };
const DE_LA_BARRE_A_DROIT_DEVANT = { depart: [25, 45] as Plage, fin: [0, 0] as Plage };

const enTirant = (angles: AngleDuTirage, sources: string[]): Releve => ({
  lectures: {
    ligneDuBuste: toutDuLong(angles.buste),
    flexionDuCoude: { depart: TENDU },
    brasSurLHorizon: {
      ...(angles.brasAuDepart && { depart: angles.brasAuDepart }),
      ...(angles.brasALaFin && { fin: angles.brasALaFin }),
    },
    ouvertureLeLongDuBuste: { fin: angles.coudesALaFin ?? PRES_DU_CORPS },
    regard: angles.regard,
  },
  ...(angles.priseEnCarrures && { priseEnCarrures: angles.priseEnCarrures }),
  sources,
});

const HAMMER =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-';
export const FITNESSVOLT = 'https://fitnessvolt.com/';
const ANDERSEN = 'https://doi.org/10.1097/JSC.0000000000000232';
const BUONSENSO = 'https://doi.org/10.3390/jfmk10030345';
const PADOVAN = 'https://doi.org/10.5114/jhk/185211';
const LEHMAN = 'https://doi.org/10.1186/1476-5918-3-4';
const FENWICK = 'https://doi.org/10.1519/JSC.0b013e3181942019';
const VASCONCELOS = 'https://doi.org/10.47206/ijsc.v3i1.190';
const TIRAGE_ACE = `${ACE}158/seated-lat-pulldown/`;
const ROWING_ACE = `${ACE}168/seated-row/`;
const ROWING_ASSIS_ACE = `${ACE}48/seated-row/`;

const ROWING_A_LA_POULIE = enTirant({ buste: [0, 0], regard: DROIT_DEVANT }, [
  ROWING_ASSIS_ACE,
  VASCONCELOS,
  LEHMAN,
  `${EXRX}BackGeneral/CBStraightBackSeatedRow`,
  `${STRENGTHLOG}cable-close-grip-seated-row/`,
  `${FITNESSVOLT}seated-cable-row/`,
]);

export const RELEVES_DES_TIRAGES = {
  tirageVertical: enTirant(
    { buste: [15, 15], regard: DE_LA_BARRE_A_DROIT_DEVANT, priseEnCarrures: [1.5, 1.5] },
    [
      TIRAGE_ACE,
      ANDERSEN,
      BUONSENSO,
      PADOVAN,
      `${EXRX}LatissimusDorsi/CBFrontPulldown`,
      `${STRENGTHLOG}lat-pulldown-with-pronated-grip/`,
    ],
  ),
  tirageNeutre: enTirant(
    { buste: [15, 15], regard: DE_LA_BARRE_A_DROIT_DEVANT, priseEnCarrures: [1, 1] },
    [
      TIRAGE_ACE,
      BUONSENSO,
      `${EXRX}LatissimusDorsi/CBParallelGripPulldown`,
      `${STRENGTHLOG}lat-pulldown-with-neutral-grip/`,
    ],
  ),
  tirageTriangle: enTirant({ buste: [15, 15], regard: DE_LA_BARRE_A_DROIT_DEVANT }, [
    TIRAGE_ACE,
    `${EXRX}LatissimusDorsi/CBCloseGripPulldown`,
    `${STRENGTHLOG}neutral-close-grip-lat-pulldown/`,
  ]),
  rowingHautMachine: enTirant({ buste: [0, 0], brasAuDepart: [40, 40], regard: DROIT_DEVANT }, [
    `${HAMMER}iso-lateral-high-row`,
    `${EXRX}BackGeneral/LVSeatedHighRowPL`,
    `${FITNESSVOLT}machine-high-row/`,
  ]),
  tirageMachineDevant: enTirant({ buste: [0, 0], brasAuDepart: [65, 75], regard: DROIT_DEVANT }, [
    `${HAMMER}iso-lateral-front-lat-pulldown`,
    `${EXRX}LatissimusDorsi/LVFrontPulldown`,
  ]),
  tirageMachine: enTirant(
    { buste: [15, 15], regard: DE_LA_BARRE_A_DROIT_DEVANT, priseEnCarrures: [1.1, 1.3] },
    [`${STRENGTHLOG}machine-lat-pulldown/`, `${EXRX}LatissimusDorsi/LVFrontPulldown`, TIRAGE_ACE],
  ),
  tirageMachineAdosse: enTirant(
    {
      buste: [5, 10],
      brasAuDepart: [75, 90],
      regard: DROIT_DEVANT,
      priseEnCarrures: [1.4, 1.6],
    },
    [`${EXRX}LatissimusDorsi/LVPulldown`, `${EXRX}LatissimusDorsi/LVPulldownH`],
  ),
  tirageHorizontal: ROWING_A_LA_POULIE,
  tirageHorizontalSureleve: ROWING_A_LA_POULIE,
  rowingMachine: enTirant({ buste: [0, 0], brasAuDepart: [-10, 0], regard: DROIT_DEVANT }, [
    ROWING_ACE,
    `${EXRX}BackGeneral/LVSeatedRow`,
    `${STRENGTHLOG}seated-machine-row/`,
    `${HAMMER}iso-lateral-row`,
  ]),
  rowingBasMachine: enTirant(
    { buste: [0, 0], brasAuDepart: [-30, -30], coudesALaFin: [20, 30], regard: DROIT_DEVANT },
    [`${HAMMER}iso-lateral-low-row`, `${EXRX}BackGeneral/LVSeatedLowRow`, ROWING_ACE],
  ),
  rowingYatesMachine: enTirant({ buste: [0, 0], brasAuDepart: [-10, 0], regard: DROIT_DEVANT }, [
    `${HAMMER}iso-lateral-d-y-row`,
    `${EXRX}BackGeneral/LVSeatedUnderhandRow`,
    ROWING_ACE,
  ]),
  rowingLargeMachine: enTirant(
    { buste: [0, 0], brasAuDepart: [0, 0], coudesALaFin: [75, 75], regard: DROIT_DEVANT },
    [`${EXRX}BackGeneral/LVWideGripSeatedRow`, VASCONCELOS, `${ACE}169/seated-high-back-rows/`],
  ),
  rowingTBarAllonge: enTirant(
    {
      buste: [-45, -45],
      coudesALaFin: [30, 45],
      regard: { depart: [-45, -45], fin: [-45, -45] },
    },
    [
      `${EXRX}BackGeneral/LVTBarRow`,
      `${STRENGTHLOG}chest-supported-dumbbell-row/`,
      `${FITNESSVOLT}chest-supported-t-bar-row-guide/`,
      'https://barbend.com/chest-supported-row/',
    ],
  ),
  rowingHalteres: enTirant(
    {
      buste: [-70, -70],
      brasALaFin: [0, 15],
      regard: { depart: [-70, -50], fin: [-70, -50] },
    },
    [
      `${EXRX}BackGeneral/DBBentOverRow`,
      `${STRENGTHLOG}dumbbell-row/`,
      'https://www.puregym.com/exercises/back/rows/dumbbell-bent-over-row/',
      FENWICK,
    ],
  ),
} satisfies Record<string, Releve>;

export const LIFE_FITNESS = 'https://www.lifefitness.com/en-us/catalog/strength-training/';
const PUREGYM_EPAULES = 'https://www.puregym.com/exercises/arms-and-shoulders/';
const CORATELLA_ELEVATIONS = 'https://doi.org/10.3390/ijerph17176015';
const CAMPOS = 'https://doi.org/10.2478/hukin-2020-0033';
const LARSEN = 'https://doi.org/10.3389/fphys.2025.1611468';
const LIU = 'https://doi.org/10.7717/peerj.17839';

export const fixe = (angle: number): Plage => [angle, angle];
const DANS_L_AXE_DU_DOSSIER = 15;
const A_L_HORIZONTALE = fixe(0);
export const DROIT_DEVANT_SOI = fixe(0);

export const RELEVES_DES_EPAULES = {
  developpeAssisMachine: {
    lectures: {
      devantLesEpaules: toutDuLong(fixe(DEVELOPPE_ASSIS.coudesDevant)),
      avantBrasDeProfil: { depart: fixe(0) },
      avantBrasDeFace: { depart: fixe(0) },
      flexionDuCoude: { fin: fixe(DEVELOPPE_ASSIS.flexionALaFin) },
      regard: toutDuLong(fixe(DANS_L_AXE_DU_DOSSIER)),
    },
    sources: [
      `${ACE}186/seated-shoulder-press/`,
      `${PUREGYM_EPAULES}shoulder-press/shoulder-press-machine/`,
      `${EXRX}DeltoidAnterior/LVShoulderPress`,
      `${STRENGTHLOG}machine-shoulder-press/`,
      `${FITNESSVOLT}shoulder-press-machine-guide/`,
      `${HAMMER}iso-lateral-shoulder-press`,
      CAMPOS,
      'https://doi.org/10.1080/14763141.2025.2590028',
      'https://doi.org/10.2165/00007256-200939080-00004',
    ],
  },
  elevationLaterale: {
    lectures: {
      ligneDuBuste: toutDuLong(fixe(-5)),
      flexionDuCoude: toutDuLong(fixe(COUDE_A_PEINE_PLIE)),
      hauteurDuBras: { fin: A_L_HORIZONTALE },
      devantLesEpaules: { fin: fixe(DEVANT_LA_LIGNE_DES_EPAULES) },
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      CORATELLA_ELEVATIONS,
      LARSEN,
      'https://doi.org/10.1519/JSC.0000000000000250',
      `${EXRX}DeltoidLateral/DBLateralRaise`,
      `${PUREGYM_EPAULES}lateral-raises/dumbbell-lateral-raise/`,
      `${STRENGTHLOG}dumbbell-lateral-raise/`,
      `${FITNESSVOLT}24069/dumbbell-lateral-raise/`,
    ],
  },
  elevationLateraleMachine: {
    lectures: {
      flexionDuCoude: toutDuLong(fixe(90)),
      avantBrasSurLHorizon: toutDuLong(A_L_HORIZONTALE),
      hauteurDuBras: { fin: A_L_HORIZONTALE },
      devantLesEpaules: { fin: fixe(DEVANT_LA_LIGNE_DES_EPAULES) },
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      CORATELLA_ELEVATIONS,
      `${EXRX}DeltoidLateral/LVLateralRaise`,
      `${STRENGTHLOG}machine-lateral-raise/`,
      `${FITNESSVOLT}machine-lateral-raise-exercise-guide/`,
      `${HAMMER}lateral-raise`,
      `${LIFE_FITNESS}selectorized/insignia-series-lateral-raise`,
    ],
  },
  oiseauPoulie: {
    lectures: {
      ligneDuBuste: toutDuLong(fixe(0)),
      flexionDuCoude: toutDuLong(fixe(COUDE_A_PEINE_PLIE)),
      hauteurDuBras: toutDuLong(A_L_HORIZONTALE),
      devantLesEpaules: { depart: [90, 95], fin: fixe(OISEAU_A_LA_POULIE.brasDevantALaFin) },
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      LIU,
      `${EXRX}DeltoidPosterior/CBStandingReverseFly`,
      `${FITNESSVOLT}cable-rear-delt-fly/`,
      `${PUREGYM_EPAULES}rear-delt-exercises/cable-rear-delt-flyes/`,
    ],
  },
  oiseauMachine: {
    lectures: {
      flexionDuCoude: toutDuLong(fixe(COUDE_A_PEINE_PLIE)),
      hauteurDuBras: toutDuLong(A_L_HORIZONTALE),
      devantLesEpaules: { fin: fixe(OISEAU_A_LA_MACHINE.brasDevantALaFin) },
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      LIU,
      'https://doi.org/10.1519/JSC.0b013e318281e1e9',
      `${EXRX}DeltoidPosterior/LVRearLateralRaise`,
      'https://barbend.com/reverse-pec-deck/',
      `${STRENGTHLOG}reverse-machine-fly/`,
      `${FITNESSVOLT}reverse-pec-deck-alternatives/`,
      `${LIFE_FITNESS}selectorized/insignia-series-pectoral-fly-rear-deltoid`,
    ],
  },
} satisfies Record<string, Releve>;
