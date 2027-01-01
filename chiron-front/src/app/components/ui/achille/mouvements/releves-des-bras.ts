import type { ReleveDuDipALaMachine } from '../enfoncer';
import type { ReleveDuCoude } from '../plier-les-bras';
import type { ReleveDeLaPompe } from '../pousser-le-sol';
import type { ReleveDuDip } from '../se-hisser';
import {
  ACE,
  DROIT_DEVANT_SOI,
  EXRX,
  FITNESSVOLT,
  LIFE_FITNESS,
  type Lecture,
  type Phase,
  type Plage,
  type Releve,
  STRENGTHLOG,
  fixe,
  toutDuLong,
} from './releves';

const PRESQUE_TENDU = 5;
const CHARGE_A_L_EPAULE = 130;
const DEVANT_LES_CUISSES = 10;

const CURL = {
  bras: 0,
  flexion: [PRESQUE_TENDU, CHARGE_A_L_EPAULE],
  ouverture: 0,
  mains: { type: 'halteres' },
} satisfies Partial<ReleveDuCoude>;

export const CURL_AUX_HALTERES: ReleveDuCoude = { ...CURL, main: 'quiTourne' };
export const CURL_MARTEAU: ReleveDuCoude = { ...CURL, main: 'marteau' };
export const CURL_INTERIEUR: ReleveDuCoude = { ...CURL, ouverture: 60, main: 'supination' };

const A_LARGEUR_D_EPAULES = {
  ...CURL,
  bras: DEVANT_LES_CUISSES,
  mains: { type: 'carrures', largeur: [1.15, 1.15] },
} satisfies Partial<ReleveDuCoude>;

export const CURL_A_LA_BARRE_COUDEE: ReleveDuCoude = {
  ...A_LARGEUR_D_EPAULES,
  main: 'demiSupination',
  mains: { type: 'barreCoudee' },
};
export const CURL_A_LA_POULIE: ReleveDuCoude = { ...A_LARGEUR_D_EPAULES, main: 'supination' };
export const CURL_A_LA_CORDE: ReleveDuCoude = {
  ...A_LARGEUR_D_EPAULES,
  main: 'marteau',
  mains: { type: 'carrures', largeur: [0.82, 0.82] },
};

export const CURL_AU_PUPITRE: ReleveDuCoude = {
  ...A_LARGEUR_D_EPAULES,
  bras: 45,
  flexion: [10, CHARGE_A_L_EPAULE],
  main: 'supination',
};

const MAINS_A_LA_POITRINE = 120;

export const EXTENSION_A_LA_CORDE: ReleveDuCoude = {
  bras: 0,
  flexion: [MAINS_A_LA_POITRINE, PRESQUE_TENDU],
  ouverture: 0,
  main: 'marteau',
  mains: { type: 'carrures', largeur: [0.3, 'auxCuisses'] },
};
export const EXTENSION_AU_V: ReleveDuCoude = {
  ...EXTENSION_A_LA_CORDE,
  main: 'enV',
  mains: { type: 'carrures', largeur: [0.56, 0.56] },
};
export const EXTENSION_AU_DESSUS_DE_LA_TETE: ReleveDuCoude = {
  bras: 155,
  serre: 5,
  flexion: [130, PRESQUE_TENDU],
  ouverture: 0,
  main: 'marteau',
  mains: { type: 'carrures', largeur: [0.35, 0.6] },
};

const COUDES_VERROUILLES = 5;

export const DIPS_POITRINE: ReleveDuDip = {
  buste: [32, 20],
  epauleSousLeCoude: 0.025,
  coudesOuverts: 30,
  flexionEnHaut: COUDES_VERROUILLES,
  priseEnCarrures: 1.15,
  appuiVersLAvant: [0, 0],
  jambes: 'pliees',
};
// WHY: buste droit, bras à l'horizontale et coude à angle droit ne tiennent pas ensemble : le corps basculerait vers
// l'avant. On garde le buste et la profondeur, et c'est l'avant-bras qui se couche un peu vers l'arrière.
export const DIPS_TRICEPS: ReleveDuDip = {
  buste: [16, 5],
  epauleSousLeCoude: 0,
  coudesOuverts: 0,
  flexionEnHaut: COUDES_VERROUILLES,
  priseEnCarrures: 1,
  appuiVersLAvant: [0.04, 0],
  jambes: 'dansLAxeDuCorps',
};
export const DIPS_A_LA_MACHINE: ReleveDuDipALaMachine = {
  depart: { brasEnArriere: 50, avantBrasEnAvant: 45 },
  fin: { brasEnArriere: 4, avantBrasEnAvant: 4 },
};
export const POMPE_AU_SOL: ReleveDeLaPompe = {
  priseEnCarrures: 1.5,
  coudesOuverts: 45,
  flexionEnHaut: COUDES_VERROUILLES,
  omoplates: [9, -10],
  poitrineOuverte: [8, 0],
  teteRelevee: 10,
};

export const POMPE_SUR_LES_GENOUX: ReleveDeLaPompe = { ...POMPE_AU_SOL, surLesGenoux: true };

const PUREGYM = 'https://www.puregym.com/exercises/';
const BARBEND = 'https://barbend.com/';
const CORATELLA_CURL = 'https://doi.org/10.3390/jfmk8010013';
const MARCOLIN = 'https://doi.org/10.7717/peerj.5165';
const UYSAL = 'https://doi.org/10.1186/s13102-026-01867-7';
const ZABALETA = 'https://doi.org/10.5114/jhk/163561';
const HUSSAIN = 'https://doi.org/10.1371/journal.pone.0228089';
const MCKENZIE = 'https://doi.org/10.3390/ijerph192013211';
const MCKENZIE_TROIS_DIPS = 'https://doi.org/10.3390/ijerph192114390';
const SU = 'https://doi.org/10.3389/fphys.2026.1989588';
const TILLAAR = 'https://doi.org/10.1055/a-1001-2526';
const INTZIEGIANNI = 'https://doi.org/10.3390/muscles5010018';

type Lectures = Partial<Record<Lecture, Partial<Record<Phase, Plage>>>>;

const plierDe = ([depart, fin]: [number, number]): Lectures => ({
  flexionDuCoude: { depart: fixe(depart), fin: fixe(fin) },
});
const BUSTE_DROIT: Lectures = {
  ligneDuBuste: toutDuLong(fixe(0)),
  regard: toutDuLong(DROIT_DEVANT_SOI),
};
const CURL_DEBOUT: Lectures = { ...BUSTE_DROIT, ...plierDe([PRESQUE_TENDU, CHARGE_A_L_EPAULE]) };
const brasFixe = (degres: number): Lectures => ({ brasDeProfil: toutDuLong(fixe(degres)) });
const SUR_LE_DOSSIER_INCLINE: Lectures = {
  ...plierDe([PRESQUE_TENDU, CHARGE_A_L_EPAULE]),
  ...brasFixe(0),
  regard: toutDuLong(fixe(40)),
};
const AVANT_BRAS_OUVERTS: Lectures = {
  avantBrasVuDeDessus: { milieu: fixe(60), fin: fixe(60) },
};

export const RELEVES_DES_BRAS = {
  curl: {
    lectures: { ...CURL_DEBOUT, ...brasFixe(0) },
    sources: [
      MARCOLIN,
      `${EXRX}Biceps/DBCurl`,
      `${STRENGTHLOG}dumbbell-curl/`,
      `${PUREGYM}arms-and-shoulders/bicep-curl/dumbbell-bicep-curls/`,
    ],
  },
  curlMarteau: {
    lectures: { ...CURL_DEBOUT, ...brasFixe(0) },
    sources: [
      UYSAL,
      `${ACE}10/hammer-curl/`,
      `${EXRX}Brachioradialis/DBHammerCurl`,
      `${STRENGTHLOG}hammer-curl/`,
      `${PUREGYM}arms-and-shoulders/bicep-curl/hammer-curls/`,
    ],
  },
  curlMarteauCorde: {
    lectures: { ...CURL_DEBOUT, ...brasFixe(DEVANT_LES_CUISSES) },
    sources: [UYSAL, `${EXRX}Brachioradialis/CBHammerCurl`, `${STRENGTHLOG}cable-curl-with-rope/`],
  },
  curlPoulie: {
    lectures: { ...CURL_DEBOUT, ...brasFixe(DEVANT_LES_CUISSES) },
    sources: [
      CORATELLA_CURL,
      `${EXRX}Biceps/CBCurl`,
      `${STRENGTHLOG}cable-curl-with-bar/`,
      `${PUREGYM}arms-and-shoulders/bicep-curl/cable-bicep-curls/`,
    ],
  },
  curlBarreCoudee: {
    lectures: { ...CURL_DEBOUT, ...brasFixe(DEVANT_LES_CUISSES) },
    sources: [CORATELLA_CURL, MARCOLIN, `${EXRX}Biceps/BBCurl`, `${STRENGTHLOG}ez-curl/`],
  },
  curlIncline: {
    lectures: SUR_LE_DOSSIER_INCLINE,
    sources: [
      ZABALETA,
      `${EXRX}Biceps/DBInclineCurl`,
      `${FITNESSVOLT}24105/incline-dumbbell-curl/`,
      `${BARBEND}incline-dumbbell-curl/`,
      `${PUREGYM}arms-and-shoulders/bicep-curl/incline-bicep-curls/`,
    ],
  },
  curlInclineMarteau: {
    lectures: SUR_LE_DOSSIER_INCLINE,
    sources: [ZABALETA, UYSAL, `${EXRX}Biceps/DBInclineCurl`, `${BARBEND}incline-dumbbell-curl/`],
  },
  curlInclineInterieur: {
    lectures: { ...SUR_LE_DOSSIER_INCLINE, ...AVANT_BRAS_OUVERTS },
    sources: [
      ZABALETA,
      'https://www.inspireusafoundation.org/inner-biceps-curl/',
      `${FITNESSVOLT}best-short-head-biceps-exercises/`,
    ],
  },
  curlInterieurAssis: {
    lectures: {
      ...plierDe([PRESQUE_TENDU, CHARGE_A_L_EPAULE]),
      ...brasFixe(0),
      ...AVANT_BRAS_OUVERTS,
    },
    sources: [
      'https://www.inspireusafoundation.org/inner-biceps-curl/',
      `${FITNESSVOLT}best-short-head-biceps-exercises/`,
    ],
  },
  curlPupitre: {
    lectures: {
      ...plierDe([10, CHARGE_A_L_EPAULE]),
      ...brasFixe(45),
      ligneDuBuste: toutDuLong(fixe(-12)),
    },
    sources: [
      'https://doi.org/10.3390/sports11020039',
      'https://doi.org/10.1002/ejsc.12279',
      'https://doi.org/10.3390/ijerph17165859',
      `${EXRX}Brachialis/LVPreacherCurl`,
      `${STRENGTHLOG}machine-bicep-curl/`,
      `${BARBEND}preacher-curl/`,
      `${ACE}184/seated-biceps-curl/`,
      `${LIFE_FITNESS}selectorized/insignia-series-biceps-curl`,
    ],
  },
  extensionPoulieCorde: {
    lectures: {
      ...plierDe([MAINS_A_LA_POITRINE, PRESQUE_TENDU]),
      ...brasFixe(0),
      ligneDuBuste: toutDuLong(fixe(-12)),
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      HUSSAIN,
      `${STRENGTHLOG}tricep-pushdown-with-rope/`,
      `${FITNESSVOLT}tricep-rope-pushdown/`,
      `${PUREGYM}arms-and-shoulders/tricep-extension/tricep-pushdowns/`,
    ],
  },
  extensionPoulieEtrier: {
    lectures: {
      ...plierDe([MAINS_A_LA_POITRINE, PRESQUE_TENDU]),
      ...brasFixe(0),
      ligneDuBuste: toutDuLong(fixe(-12)),
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      HUSSAIN,
      `${EXRX}Triceps/CBPushdownVBar`,
      `${STRENGTHLOG}tricep-pushdown-with-bar/`,
      `${FITNESSVOLT}rope-vs-straight-bar-vs-v-bar/`,
      `${BARBEND}triceps-pushdown/`,
    ],
  },
  extensionNuqueCorde: {
    lectures: {
      ...plierDe([130, PRESQUE_TENDU]),
      ...brasFixe(155),
      ligneDuBuste: toutDuLong(fixe(-15)),
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      'https://doi.org/10.1080/17461391.2022.2100279',
      `${EXRX}Triceps/CBStandingTricepsExtensionRope`,
      `${STRENGTHLOG}overhead-cable-triceps-extension/`,
      `${PUREGYM}arms-and-shoulders/tricep-extension/overhead-tricep-extension/`,
      `${BARBEND}overhead-triceps-extension/`,
    ],
  },
  dips: {
    lectures: {
      ligneDuBuste: { depart: fixe(-20), fin: fixe(-32) },
      flexionDuCoude: { depart: fixe(COUDES_VERROUILLES), fin: fixe(110) },
      hauteurDuBras: { fin: [5, 7] },
      devantLesEpaules: { fin: fixe(-60) },
      regard: { depart: [-15, 0], fin: [-20, 0] },
    },
    sources: [
      MCKENZIE,
      MCKENZIE_TROIS_DIPS,
      `${EXRX}PectoralSternal/BWChestDip`,
      `${STRENGTHLOG}bar-dip/`,
      `${PUREGYM}chest/dips/`,
      `${BARBEND}dips/`,
    ],
  },
  dipsTriceps: {
    lectures: {
      ligneDuBuste: { depart: fixe(-5), fin: fixe(-12) },
      flexionDuCoude: { depart: fixe(COUDES_VERROUILLES), fin: [110, 118] },
      hauteurDuBras: { fin: fixe(0) },
      devantLesEpaules: { fin: fixe(-90) },
      regard: { depart: [-15, 0], fin: [-15, 0] },
    },
    sources: [
      MCKENZIE,
      MCKENZIE_TROIS_DIPS,
      `${EXRX}Triceps/BWTriDip`,
      `${STRENGTHLOG}bar-dip/`,
      `${PUREGYM}arms-and-shoulders/tricep-extension/tricep-dips/`,
      `${BARBEND}dips/`,
    ],
  },
  dipsMachine: {
    lectures: {
      brasDeProfil: { depart: fixe(-50), fin: fixe(-4) },
      flexionDuCoude: { depart: [90, 95], fin: fixe(8) },
      regard: toutDuLong(DROIT_DEVANT_SOI),
    },
    sources: [
      MCKENZIE,
      `${EXRX}Triceps/LVTriDip`,
      `${LIFE_FITNESS}plate-loaded/plate-loaded-seated-dip`,
    ],
  },
  pompe: {
    lectures: {
      flexionDuCoude: { depart: fixe(COUDES_VERROUILLES) },
      devantLesEpaules: { fin: fixe(-45) },
      avantBrasDeProfil: { fin: fixe(0) },
      avantBrasDeFace: { fin: fixe(0) },
    },
    priseEnCarrures: [1.45, 1.7],
    poussee: -90,
    sources: [
      SU,
      TILLAAR,
      INTZIEGIANNI,
      `${ACE}41/push-up/`,
      `${EXRX}PectoralSternal/BWPushup`,
      `${STRENGTHLOG}push-up/`,
      `${PUREGYM}chest/press-up/push-ups/`,
      `${BARBEND}push-up/`,
      'https://www.nasm.org/resource-center/exercise-library/push-up',
    ],
  },
} satisfies Record<string, Releve>;
