import type { SurLaStatue } from '../geste';
import { type Installer, unPiedDevantLAutre, deboutPenche } from '../installer';
import {
  type ReleveDeLElevation,
  type ReleveDeLOiseau,
  type ReleveDuDeveloppeAssis,
  adosseLaTeteLibre,
  adosseLaTetePosee,
  axeDuLevier,
  droit,
  elever,
  epaisseurDuCoude,
  ouvrirLesBras,
  pousserAuDessus,
} from '../lever-les-bras';
import type { Triplet } from '../pose';
import { epauleDe } from '../reperes';
import { type Repetition, repeter } from './appuis';
import { type Dossier, enPoussant, sellerieDe } from './bancs';
import { DOS_AU_DOSSIER } from './releves';

export const ADOSSE_A_QUINZE: Dossier = { penche: 15, pied: [0, 0.42, -0.13], longueur: 0.86 };
export const ADOSSE_JUSQU_AUX_EPAULES: Dossier = { ...ADOSSE_A_QUINZE, longueur: 0.62 };

const BUSTE_PENCHE_VERS_L_AVANT = -5;
const BUSTE_DROIT = 0;
const POULIES_RAPPROCHEES = -0.2;
const LOIN_DEVANT = 1.15;

export const DEBOUT_GENOUX_SOUPLES: Installer = deboutPenche({
  tibia: 4,
  genou: 8,
  ecartDesPieds: 0.8,
});
export const UN_PIED_DEVANT: Installer = unPiedDevantLAutre({
  entreLesPieds: 0.36,
  genou: 8,
  ecartDesPieds: 0.7,
});

export const selonLeDeveloppeAssis =
  (releve: ReleveDuDeveloppeAssis, axe: Triplet, tempo: Repetition = {}): SurLaStatue =>
  (squelette) => {
    const sellerie = sellerieDe(ADOSSE_A_QUINZE);
    const corps = adosseLaTetePosee(releve.corps, releve.poitrineOuverte, sellerie, squelette);
    const { poser, pivot } = pousserAuDessus(releve, axe, corps, squelette);
    return { cles: enPoussant((part) => poser(part), tempo), pivot };
  };

export const selonLElevationDebout =
  (releve: ReleveDeLElevation, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const corps = droit(BUSTE_PENCHE_VERS_L_AVANT, DEBOUT_GENOUX_SOUPLES, squelette);
    return { cles: repeter(elever(releve, corps, squelette), tempo) };
  };

export const selonLElevationAssise =
  (releve: ReleveDeLElevation, axe: Triplet, colonne: number, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const corps = adosseLaTeteLibre(DOS_AU_DOSSIER, sellerieDe(ADOSSE_A_QUINZE), squelette);
    const poser = elever(releve, corps, squelette);
    const horsDuCoude = epaisseurDuCoude(poser, squelette);
    return {
      cles: repeter(poser, tempo),
      pivot: axeDuLevier(poser, squelette, axe, { type: 'coussins', horsDuCoude }),
      leviers: { forme: 'laterale', colonne, horsDuCoude },
    };
  };

export const selonLOiseauDebout =
  (releve: ReleveDeLOiseau, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const corps = droit(BUSTE_DROIT, UN_PIED_DEVANT, squelette);
    const poser = ouvrirLesBras(releve, corps, squelette);
    const { y, z } = epauleDe(squelette.poser(poser(1)));
    return {
      cles: repeter(poser, tempo),
      ancre: [POULIES_RAPPROCHEES, y, z + LOIN_DEVANT],
    };
  };

export const selonLOiseauAssis =
  (
    releve: ReleveDeLOiseau,
    buste: number,
    installer: Installer,
    axe: Triplet,
    tempo: Repetition,
  ): SurLaStatue =>
  (squelette) => {
    const poser = ouvrirLesBras(releve, droit(buste, installer, squelette), squelette);
    return {
      cles: repeter(poser, tempo),
      pivot: axeDuLevier(poser, squelette, axe, { type: 'mains' }),
    };
  };
