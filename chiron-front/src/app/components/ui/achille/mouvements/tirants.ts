import {
  type Installer,
  assisFaceALaPlateforme,
  assisSur,
  deboutContreLeCoussin,
  deboutPenche,
} from '../installer';
import type { SurLaStatue } from '../geste';
import type { Jambe } from '../pose';
import { type Banc, planDe } from '../sellerie';
import { type ReleveDuTirage, type Trajet, tirer } from '../tirer';
import { type Repetition, repeter } from './appuis';
import { TABOURET } from './postures';

const GENOUX_UN_PEU_PLIES = 20;
const RECUL_DU_SIEGE_AU_PLUS = 0.5;

export const ASSIS_D_APLOMB: Installer = assisSur(planDe(TABOURET as Banc), {
  tibia: 0,
  ecartDesPieds: 1.2,
});

export const jambesSurLaPlateforme = (assise: Banc, jambe: Jambe): Installer =>
  assisFaceALaPlateforme(planDe(assise), jambe, GENOUX_UN_PEU_PLIES, RECUL_DU_SIEGE_AU_PLUS);

export const PENCHE_EN_EQUILIBRE: Installer = deboutPenche({
  tibia: 6,
  genou: GENOUX_UN_PEU_PLIES,
  ecartDesPieds: 1,
});

export const HAUTEUR_DU_REPOSE_PIEDS = 0.06;
export const PENCHE_SUR_LE_COUSSIN: Installer = deboutContreLeCoussin(
  { tibia: 12, genou: 12, ecartDesPieds: 1 },
  HAUTEUR_DU_REPOSE_PIEDS,
  -0.3,
);

const LIBRE: Trajet = { type: 'libre' };

export const selonLeTirage =
  (
    releve: ReleveDuTirage,
    installer: Installer,
    trajet: Trajet = LIBRE,
    tempo: Repetition = {},
  ): SurLaStatue =>
  (squelette) => {
    const { poser, centre } = tirer(releve, installer, trajet, squelette);
    return {
      cles: repeter(poser, tempo),
      ...(trajet.type === 'levier' && { pivot: centre }),
    };
  };
