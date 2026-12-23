import { Geste } from '../geste';
import { Bras, Jambe, Pose } from '../pose';
import { DEBOUT, debout, surLeBuste } from './postures';

const RECEPTION: Jambe = { pied: [0.19, 0, 0], ouverture: 20, genou: [0.5, 0, 1] };
export const SUR_LES_CLAVICULES = surLeBuste([0.28, 1.46, 0.15], [0.35, -0.2, 1]);
export const VERROUILLE = surLeBuste([0.36, 1.98, -0.02], [1, 0, 0.1]);

export const auSol = (ecart: number): Pose => ({
  bassin: [0, 0.54, -0.3],
  penche: 58,
  dos: -4,
  tete: -20,
  bras: { main: [ecart, 0.235, 0.1], coude: [0.5, 0, -1] },
  jambe: DEBOUT,
});

export const extension = (ecart: number): Pose =>
  debout({
    bassin: [0, 0.96, 0],
    penche: -4,
    haussement: 12,
    bras: { main: [ecart, 1.02, 0.15], coude: [1, 0.5, 0] },
    jambe: { ...DEBOUT, talon: 32 },
  });

export const accroupi = (bras: Bras): Pose => ({
  bassin: [0, 0.6, -0.17],
  penche: 20,
  tete: -8,
  bras,
  jambe: RECEPTION,
});

export const RELEVE = (bras: Bras): Pose =>
  debout({ bassin: [0, 0.89, 0], bras, jambe: RECEPTION });

export const HALTEROPHILIE = {
  epaule: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.4, pause: 0.5, pose: auSol(0.3) },
      { duree: 0.8, pose: extension(0.3) },
      { duree: 0.4, pause: 0.2, pose: accroupi(SUR_LES_CLAVICULES) },
      { duree: 0.9, pause: 0.6, pose: RELEVE(SUR_LES_CLAVICULES) },
    ],
  },
  epauleJete: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.6, pause: 0.5, pose: auSol(0.3) },
      { duree: 0.8, pose: extension(0.3) },
      { duree: 0.4, pause: 0.2, pose: accroupi(SUR_LES_CLAVICULES) },
      { duree: 0.9, pause: 0.4, pose: RELEVE(SUR_LES_CLAVICULES) },
      { duree: 0.7, pause: 0.6, pose: RELEVE(VERROUILLE) },
    ],
  },
  arrache: {
    porte: 'mains',
    azimut: 48,
    cles: [
      { duree: 1.6, pause: 0.5, pose: auSol(0.52) },
      { duree: 0.8, pose: extension(0.5) },
      { duree: 0.45, pause: 0.3, pose: accroupi(surLeBuste([0.5, 1.92, -0.03], [1, 0, -0.4])) },
      { duree: 0.9, pause: 0.6, pose: RELEVE(surLeBuste([0.5, 1.92, -0.03], [1, 0, -0.4])) },
    ],
  },
  thruster: {
    porte: 'mains',
    azimut: 42,
    cles: [
      {
        duree: 1.3,
        pause: 0.1,
        pose: { ...accroupi(SUR_LES_CLAVICULES), bassin: [0, 0.47, -0.22] },
      },
      { duree: 0.9, pause: 0.35, pose: RELEVE(VERROUILLE) },
      { duree: 0.7, pose: RELEVE(SUR_LES_CLAVICULES) },
    ],
  },
} satisfies Record<string, Geste>;
