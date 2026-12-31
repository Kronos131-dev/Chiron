import { differer } from '../differe';
import { Decor, Geste } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import { melanger, repeter } from './appuis';
import { POITRINE_CALEE, contreLeCoussin, ramerAuxLeviers } from './dos';
import {
  COUDES_VERS_L_EXTERIEUR,
  PRONATION,
  SUPINATION,
  brasVersLAncre,
  tirerVers,
  versLaPoulie,
} from './membres';
import { TABOURET, assis } from './postures';
import {
  ROWING_BAS,
  ROWING_LARGE,
  ROWING_YATES,
  TIRAGE_ADOSSE,
  TIRAGE_CLASSIQUE,
  TIRAGE_DEVANT,
} from './releves';
import { ASSIS_D_APLOMB, selonLeTirage } from './tirants';
import {
  LEVIERS_DERRIERE_LA_TETE,
  MAIN_SUR_LE_BOUDIN,
  POITRINE_ET_CUISSES_CALEES,
  SIEGE_A_BOUDIN,
  TIRER,
  tirageHaut,
} from './tirage';
import { dUnSeulBras } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const LEVIERS_DEVANT_SOI: Triplet = [0, 2.35, 0.42];

const tirerLesLeviersDevantSoi = (): Geste => ({
  ...tirageHaut({
    ecart: [0.34, 0.3],
    depart: (pose) => brasVersLAncre(pose, 0.34, LEVIERS_DEVANT_SOI),
    arrivee: [0.12, 0.235],
    charge: versLaPoulie(LEVIERS_DEVANT_SOI),
    coudes: [0.9, -0.5, 0.5],
    detour: [0, 0, -0.05],
  }),
  pivot: LEVIERS_DERRIERE_LA_TETE,
  leviers: { forme: 'sagittal', colonne: -0.8 },
  decor: POITRINE_ET_CUISSES_CALEES,
  pourLaStatue: selonLeTirage(
    TIRAGE_DEVANT,
    ASSIS_D_APLOMB,
    { type: 'levier', centre: LEVIERS_DERRIERE_LA_TETE },
    TIRER,
  ),
});

const LEVIERS_DEVANT_LA_POITRINE: Triplet = [0.52, 1.35, 1.1];
const tirageClassique = (): Geste => ({
  ...tirerLesLeviersDevantSoi(),
  pivot: LEVIERS_DEVANT_LA_POITRINE,
  leviers: { forme: 'sagittal', colonne: 1.35 },
  decor: SIEGE_A_BOUDIN,
  pourLaStatue: selonLeTirage(
    TIRAGE_CLASSIQUE,
    ASSIS_D_APLOMB,
    { type: 'levier', centre: LEVIERS_DEVANT_LA_POITRINE },
    TIRER,
  ),
});

const DOSSIER: Decor[] = [
  TABOURET,
  { type: 'banc', de: [0, 0.68, -0.27], a: [0, 1.1, -0.325], dossier: true, contre: 'dos' },
];
const LEVIERS_DERRIERE_SOI: Triplet = [0, 2.35, 0.2];
const adosse = (part: number): Appui => ({
  ...assis(),
  penche: -7,
  dos: melanger(-1, -4, part),
  tete: melanger(4, 6, part),
});

const LEVIERS_DERRIERE_LE_DOSSIER: Triplet = [0.5, 1.6, -0.52];
const AXE_DU_ROWING_BAS: Triplet = [0.42, 1.95, 0.34];
const AXE_DU_ROWING_YATES: Triplet = [0.4, 1.95, 0.22];
const AXE_DU_ROWING_LARGE: Triplet = [0.6, 1.98, 0.4];
const LEVIERS_DU_BAS: Triplet = [0.24, 0.45, 0.95];
const LEVIERS_AU_DESSUS: Triplet = [0.24, 0.72, 1.3];
const LEVIERS_ECARTES: Triplet = [0.42, 0.95, 1.6];

const tirerDepuisLeBas = (): Geste => ({
  porte: 'mains',
  azimut: 140,
  pivot: AXE_DU_ROWING_BAS,
  pourLaStatue: ramerAuxLeviers(ROWING_BAS, AXE_DU_ROWING_BAS),
  leviers: { forme: 'sagittal', colonne: 0.95 },
  decor: POITRINE_CALEE,
  cles: repeter(
    contreLeCoussin({
      depart: (pose) => brasVersLAncre(pose, 0.24, LEVIERS_DU_BAS),
      arrivee: [-0.05, 0.09],
      ecart: [0.24, 0.26],
      charge: versLaPoulie(LEVIERS_DU_BAS),
      coudes: [0.4, -0.9, -0.2],
    }),
    TIRER,
  ),
});

const MAIN_SUR_LA_CUISSE: Bras = {
  main: [0.2, 0.66, 0.24],
  coude: [1, 0, -0.6],
  paume: [0, -0.5, 0.9],
};

export const MACHINES_DE_DOS = differer({
  tirageMachineDevant: tirerLesLeviersDevantSoi,
  tirageMachine: tirageClassique,
  tirageMachineDevantUnBras: () =>
    dUnSeulBras(tirerLesLeviersDevantSoi(), { ...MAIN_SUR_LE_BOUDIN, vide: true }),
  tirageMachineAdosse: () => ({
    porte: 'mains',
    azimut: 35,
    pivot: LEVIERS_DERRIERE_LE_DOSSIER,
    leviers: { forme: 'sagittal' },
    pourLaStatue: selonLeTirage(
      TIRAGE_ADOSSE,
      ASSIS_D_APLOMB,
      { type: 'levier', centre: LEVIERS_DERRIERE_LE_DOSSIER },
      TIRER,
    ),
    decor: DOSSIER,
    cles: repeter(
      tirerVers({
        tronc: adosse,
        depart: (pose) => brasVersLAncre(pose, 0.44, LEVIERS_DERRIERE_SOI),
        arrivee: [0.15, 0.16],
        ecart: [0.44, 0.38],
        charge: versLaPoulie(LEVIERS_DERRIERE_SOI),
        coudes: COUDES_VERS_L_EXTERIEUR,
        omoplates: [-4, 12],
        haussement: [8, -7],
        detour: [0, 0, 0.05],
      }),
      TIRER,
    ),
  }),
  rowingBasMachine: tirerDepuisLeBas,
  rowingBasMachineUnBras: () => dUnSeulBras(tirerDepuisLeBas(), MAIN_SUR_LA_CUISSE),
  rowingYatesMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: AXE_DU_ROWING_YATES,
    pourLaStatue: ramerAuxLeviers(ROWING_YATES, AXE_DU_ROWING_YATES),
    leviers: { forme: 'sagittal', colonne: 0.95 },
    decor: POITRINE_CALEE,
    cles: repeter(
      contreLeCoussin({
        depart: (pose) => brasVersLAncre(pose, 0.23, LEVIERS_AU_DESSUS),
        arrivee: [-0.09, 0.11],
        ecart: [0.23, 0.25],
        charge: versLaPoulie(LEVIERS_AU_DESSUS),
        prise: SUPINATION,
        coudes: [0.3, -1, 0],
      }),
      TIRER,
    ),
  }),
  rowingLargeMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: AXE_DU_ROWING_LARGE,
    pourLaStatue: ramerAuxLeviers(ROWING_LARGE, AXE_DU_ROWING_LARGE),
    leviers: { forme: 'sagittal', colonne: 0.95 },
    decor: POITRINE_CALEE,
    cles: repeter(
      contreLeCoussin({
        depart: (pose) => brasVersLAncre(pose, 0.42, LEVIERS_ECARTES),
        arrivee: [0.1, 0.12],
        ecart: [0.42, 0.45],
        charge: versLaPoulie(LEVIERS_ECARTES),
        prise: PRONATION,
        coudes: [1, -0.6, 0],
        omoplates: [-10, 15],
      }),
      TIRER,
    ),
  }),
});
