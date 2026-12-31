import { type ReleveDuDipALaMachine, enfoncerLesPoignees } from '../enfoncer';
import type { SurLaStatue } from '../geste';
import { type CorpsInstalle, adosseLaTeteLibre, caleContreLeDossier } from '../lever-les-bras';
import type { Triplet } from '../pose';
import { type ReleveDeLaPompe, pousserLeSol } from '../pousser-le-sol';
import { type ReleveDuDip, seHisser } from '../se-hisser';
import { type Repetition, repeter } from './appuis';
import { type Dossier, sellerieDe } from './bancs';
import { DOS_AU_DOSSIER } from './releves';

export const ADOSSE_DROIT: Dossier = {
  penche: 5,
  pied: [0, 0.42, -0.13],
  longueur: 0.86,
  largeur: 0.26,
};

export const selonLeDip =
  (releve: ReleveDuDip, hauteur: number, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const { poser, ecart } = seHisser(releve, hauteur, squelette);
    return {
      cles: repeter(poser, tempo),
      decor: [{ type: 'paralleles', hauteur, z: 0, ecart }],
    };
  };

export const selonLeDipALaMachine =
  (releve: ReleveDuDipALaMachine, axe: Triplet, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const sellerie = sellerieDe(ADOSSE_DROIT);
    const adosse = adosseLaTeteLibre(DOS_AU_DOSSIER, sellerie, squelette);
    const enfoncer = (corps: CorpsInstalle) => enfoncerLesPoignees(releve, axe, corps, squelette);
    const coudesEnArriere = enfoncer(adosse).poser(0);
    const bassin = caleContreLeDossier(coudesEnArriere, sellerie.dossier, squelette);
    const { poser, pivot } = enfoncer({ ...adosse, tronc: { ...adosse.tronc, bassin } });
    return { cles: repeter(poser, tempo), pivot };
  };

export const selonLaPompe =
  (releve: ReleveDeLaPompe, tempo: Repetition): SurLaStatue =>
  (squelette) => ({ cles: repeter(pousserLeSol(releve, squelette), tempo) });
