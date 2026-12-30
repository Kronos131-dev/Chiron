import { differer } from '../differe';
import { Decor, Geste } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import { melanger, repeter } from './appuis';
import { POITRINE_CALEE, contreLeCoussin } from './dos';
import {
  COUDES_VERS_L_EXTERIEUR,
  PRONATION,
  SUPINATION,
  brasVersLAncre,
  tirerVers,
  versLaPoulie,
} from './membres';
import { TABOURET, assis } from './postures';
import { MAIN_SUR_LE_BOUDIN, TIRER, tirageHaut } from './tirage';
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
  pivot: [0.52, 1.35, 1.1],
  leviers: { forme: 'sagittal', colonne: 1.35 },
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

const LEVIERS_DU_BAS: Triplet = [0.24, 0.45, 0.95];
const LEVIERS_AU_DESSUS: Triplet = [0.24, 0.72, 1.3];
const LEVIERS_ECARTES: Triplet = [0.42, 0.95, 1.6];

const tirerDepuisLeBas = (): Geste => ({
  porte: 'mains',
  azimut: 140,
  pivot: [0.42, 1.95, 0.4],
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
  tirageMachineDevantUnBras: () =>
    dUnSeulBras(tirerLesLeviersDevantSoi(), { ...MAIN_SUR_LE_BOUDIN, vide: true }),
  tirageMachineAdosse: () => ({
    porte: 'mains',
    azimut: 35,
    pivot: [0.56, 1.38, -0.8],
    leviers: { forme: 'sagittal' },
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
    pivot: [0.4, 1.95, 0.15],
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
    pivot: [0.6, 1.95, 0.24],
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
