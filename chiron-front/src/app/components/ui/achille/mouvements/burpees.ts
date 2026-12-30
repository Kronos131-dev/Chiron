import { differer } from '../differe';
import { Cle } from '../geste';
import { Bras, Pose } from '../pose';
import {
  BRAS_AU_CIEL,
  BRAS_LANCES,
  BRAS_QUI_FREINENT,
  BRAS_QUI_MONTENT,
  BRAS_RELACHES,
  Temps,
  decollerDesDeuxPieds,
  enUnSeulElan,
  flechiSurDeuxPieds,
  voler,
} from './envol';
import { EN_APPUI_BRAS_TENDUS, POITRINE_AU_SOL } from './poussee';
import { ACCROUPI_MAINS_AU_SOL, PIEDS_QUI_VOLENT } from './tronc';

export const MAINS_VERS_LE_SOL: Bras = {
  bras: [0.2, -0.8, 0.55],
  avant: [0, -0.85, 0.5],
  tendue: true,
  pronation: 110,
};
const MAINS_QUI_QUITTENT_LE_SOL: Pose = {
  ...ACCROUPI_MAINS_AU_SOL,
  bassin: [0, 0.44, -0.08],
  penche: 60,
  tete: -20,
  jambe: { ...ACCROUPI_MAINS_AU_SOL.jambe, talon: 20 },
  bras: { ...ACCROUPI_MAINS_AU_SOL.bras, main: [0.25, 0.17, 0.42] },
};

// WHY: les mains quittent le sol avant que les jambes poussent, les bras montent par l'avant pendant que
// la cheville, le genou et la hanche s'ouvrent ensemble. Partir du sol bras au ciel d'un seul coup ferait
// passer les mains à travers les épaules.
const bondirDepuisLeSol = (): Temps[] => {
  const pousse = decollerDesDeuxPieds(BRAS_QUI_MONTENT);
  const contact = flechiSurDeuxPieds(0.14, BRAS_LANCES);
  return [
    { duree: 0.1, pose: MAINS_QUI_QUITTENT_LE_SOL },
    { duree: 0.12, pose: flechiSurDeuxPieds(0.78, MAINS_VERS_LE_SOL) },
    { duree: 0.12, pose: flechiSurDeuxPieds(0.36, BRAS_LANCES) },
    { duree: 0.12, pose: pousse },
    ...voler(pousse, contact, { hauteur: 0.2, bras: BRAS_AU_CIEL }),
    { duree: 0.2, pose: flechiSurDeuxPieds(0.42, BRAS_QUI_FREINENT) },
  ];
};

const enchainerUnBurpee = (): Cle[] => [
  {
    duree: 0.4,
    pause: 0.12,
    effort: 'passage',
    pose: flechiSurDeuxPieds(0.03, BRAS_RELACHES),
  },
  {
    duree: 0.6,
    effort: 'excentrique',
    par: [
      { part: 0.36, pose: flechiSurDeuxPieds(0.5, MAINS_VERS_LE_SOL) },
      { part: 0.62, pose: flechiSurDeuxPieds(0.95, MAINS_VERS_LE_SOL) },
      { part: 0.84, pose: MAINS_QUI_QUITTENT_LE_SOL },
    ],
    pose: ACCROUPI_MAINS_AU_SOL,
  },
  {
    duree: 0.36,
    effort: 'explosif',
    par: [{ part: 0.5, pose: PIEDS_QUI_VOLENT }],
    pose: EN_APPUI_BRAS_TENDUS,
  },
  { duree: 0.55, effort: 'excentrique', pose: POITRINE_AU_SOL },
  { duree: 0.5, effort: 'concentrique', pose: EN_APPUI_BRAS_TENDUS },
  {
    duree: 0.36,
    effort: 'explosif',
    par: [{ part: 0.5, pose: PIEDS_QUI_VOLENT }],
    pose: ACCROUPI_MAINS_AU_SOL,
  },
  enUnSeulElan(bondirDepuisLeSol(), { suite: true }),
];

export const BURPEES = differer({
  burpee: () => ({ azimut: 58, cles: enchainerUnBurpee() }),
});
