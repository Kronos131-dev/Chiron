import type { ReleveDeLaTraction } from '../a-la-barre';
import type { ReleveDuBanc } from '../sur-le-banc';
import { POIGNET_SOUS_LA_CHARGE, VERROUILLE } from './membres';

export type Lecture =
  | 'hautDuDos'
  | 'cuisse'
  | 'tibia'
  | 'ouvertureDuBras'
  | 'flexionDuCoude'
  | 'elevationDuBras'
  | 'planDuBras'
  | 'ligneDuBuste';
export type Plage = [auMoins: number, auPlus: number];
export type Phase = 'depart' | 'milieu' | 'fin';

// WHY: ce qu'un athlète montre à trois moments de la montée, en degrés, tel que lu dans les sources et validé
// sur la page « Planches de référence ». Les solveurs partent de ces angles ; les tests y ramènent la statue.
export interface Releve {
  lectures: Partial<Record<Lecture, Partial<Record<Phase, Plage>>>>;
  priseEnCarrures: Plage;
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
export const COUCHE_A_PONTAGE_MARQUE: ReleveDuBanc = {
  inclinaisonDuHautDuDos: 22.5,
  extensionThoracique: 17,
  extensionLombaireAuPlus: 31,
  reculDesEpaules: 0.041,
  omoplatesBasses: 4,
  tibia: 22,
  ecartDesPieds: 1.1,
  priseEnCarrures: PRISE_DU_COUCHE,
  coudeEnBasAuPlus: COUDE_EN_BAS[1],
  ouverture: [48, 68, 75],
  verrou: VERROUILLE.verrou!,
  poignet: POIGNET_SOUS_LA_CHARGE,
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
