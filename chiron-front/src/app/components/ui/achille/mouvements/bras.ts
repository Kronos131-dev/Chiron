import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import { Repetition, enCharniere, jalonner, melanger, repeter, selon } from './appuis';
import { DECLINE, type Dossier, INCLINE, PETITS_DISQUES, PLAT, dessiner, installer } from './bancs';
import {
  Charniere,
  POUCES_DEVANT,
  PRONATION,
  SUPINATION,
  brasPendants,
  contreLesCuisses,
  flechir,
  lEpaule,
  melangerLesAxes,
  pencherAvec,
  plierLeCoude,
  replier,
} from './membres';
import { FENDU, MAIN_LIBRE, TABOURET, assis, bancVentral, debout } from './postures';
import {
  A_CINQUANTE_DU_SOL,
  ADOSSE_PRESQUE_DROIT,
  DEBOUT,
  DOS_A_LA_POULIE,
  FACE_A_LA_POULIE_AU_SOL,
  SOUS_LA_POULIE_HAUTE,
  avecLEtrier,
  avecLaCorde,
  selonLesCoudes,
  selonLesCoudesAdosse,
  selonLesCoudesAuPupitre,
  selonLesCoudesDevantLesCuisses,
} from './flexions';
import {
  CURL_A_LA_BARRE_COUDEE,
  CURL_A_LA_CORDE,
  CURL_A_LA_POULIE,
  CURL_AU_PUPITRE,
  CURL_AUX_HALTERES,
  CURL_INTERIEUR,
  CURL_MARTEAU,
  EXTENSION_A_LA_CORDE,
  EXTENSION_AU_DESSUS_DE_LA_TETE,
  EXTENSION_AU_V,
} from './releves-des-bras';
import { ASSISE_DROITE, ASSIS_ADOSSE, DEBOUT_GAINE, DERRIERE_LA_BARRE, fendu } from './poussee';

export const FLECHIR: Repetition = { aller: 1.1, retour: 1.9, enHaut: 0.3, enBas: 0.2 };
const MONTER_PUIS_FREINER: Repetition = { aller: 1, retour: 2, enHaut: 0.3, enBas: 0.2 };
export const AVEC_UNE_PAUSE_EN_HAUT: Repetition = { ...MONTER_PUIS_FREINER, enHaut: 0.6 };
const SANS_ELAN_NI_PAUSE: Repetition = { aller: 1.1, retour: 1.7, enHaut: 0.1, enBas: 0.1 };
export const ETENDRE: Repetition = { aller: 1.1, retour: 1.7, enHaut: 0.4, enBas: 0.2 };
const COUDE_TENDU = 7;
const COUDE_PLIE = 138;
export const EN_ARRIERE: Triplet = [0, 0, -1];

type Appui = Omit<Pose, 'bras'>;
type Prises = (part: number) => Triplet;

const flexionA = (part: number) => melanger(COUDE_TENDU, COUDE_PLIE, part);
export const coudeAuCorps = (): Triplet => [0.15, -1, 0.015];

export const EN_SUPINATION: Prises = () => SUPINATION;
export const EN_PRONATION: Prises = () => PRONATION;
export const EN_MARTEAU: Prises = (part) => melangerLesAxes(POUCES_DEVANT, [0, 1, -0.5], part);
export const EN_TOURNANT: Prises = (part) => [
  selon(part, 0, 0.6, 1, 1, 1),
  0,
  selon(part, 1, 0.8, 0.15, 0, 0),
];

const devantLesCuisses = (part: number): Triplet => [0.15, -1, 0.3 - 0.14 * part];

export const tenirUneBarre = (
  appui: Appui,
  ecart: number,
  prises: Prises,
  reste: Partial<Charniere> = {},
  plieA?: number,
): Cle[] =>
  repeter(
    (part) => ({
      ...appui,
      bras: plierLeCoude(appui, {
        bras: devantLesCuisses(part),
        flexion: melanger(14, COUDE_PLIE, part),
        ecart,
        prise: prises(part),
        ...reste,
        ...(plieA && { flexion: melanger(COUDE_TENDU, plieA, part) }),
      }),
    }),
    FLECHIR,
  );

export const flechirLibre = (
  appui: Appui,
  prises: Prises,
  haut: (part: number) => Triplet = coudeAuCorps,
  autre?: Bras,
): Cle[] =>
  repeter(
    (part) => ({
      ...appui,
      bras: replier(haut(part), flexionA(part), prises(part)),
      ...(autre && { brasDroit: autre }),
    }),
    FLECHIR,
  );

const DEVANT: Triplet = [0, 0, 1];

// WHY: paumes face à face, le pouce reste perpendiculaire à l'avant-bras et tourne avec lui. Fixé dans
// l'espace, il casserait le poignet à un bout de la course.
export const pouceNeutre = (bras: Triplet, flexion: number, vers: Triplet): Triplet =>
  flechir(bras, flexion + 90, vers);

const enDemiSupination = (flexion: number, bras: Triplet): Triplet => {
  const pouce = pouceNeutre(bras, flexion, DEVANT);
  const norme = Math.hypot(...pouce);
  return [1, (0.45 * pouce[1]) / norme, (0.45 * pouce[2]) / norme];
};
const POULIE_AU_SOL: Triplet = [0, 0.12, 0.78];
const PRISE_DEVANT_LA_CUISSE = 0.045;
const COUDE_DEVERROUILLE = 5;

// WHY: bras tendus, la barre repose devant les cuisses et non dedans. L'inclinaison du bras se déduit de
// ce contact, et le coude garde ensuite cette place : seul l'avant-bras tourne.
export const flechirDevantSoi = (
  appui: Appui,
  ecart: number,
  prises: (flexion: number, bras: Triplet) => Triplet,
  plieA = COUDE_PLIE,
): Cle[] => {
  const epaule = lEpaule(appui);
  const [, hauteur] = brasPendants(appui, ecart, epaule[2]);
  const devant = contreLesCuisses(appui, hauteur) + PRISE_DEVANT_LA_CUISSE;
  const main = brasPendants(appui, ecart, devant);
  const bras = main.map((axe, rang) => axe - epaule[rang]) as Triplet;
  return repeter((part) => {
    const flexion = melanger(COUDE_DEVERROUILLE, plieA, part);
    return {
      ...appui,
      bras: plierLeCoude(appui, { bras, flexion, ecart, prise: prises(flexion, bras) }),
    };
  }, FLECHIR);
};

const ouvertVersLExterieur = (part: number): Bras =>
  replier([0.22, -1, 0.02 + 0.08 * part], flexionA(part), [0.7, 0, -0.7], [0.85, 0, 1]);

const BRAS_LE_LONG_DU_DOSSIER: Triplet = [0.24, -1, 0.04];
const AVANT_LES_PECTORAUX = 124;
const A_COTE_DU_BUSTE: Triplet = [0.22, 0, 1];

// WHY: sur banc incliné, tout l'intérêt est l'épaule en extension : le bras pend derrière le buste et
// n'avance pas. L'avant-bras s'arrête avant que l'haltère ne touche la poitrine.
const flechirIncline = (prises: Prises): Cle[] => {
  const appui = installer(A_CINQUANTE_DU_SOL, { pont: 6, omoplates: 8 });
  return repeter((part) => {
    const flexion = melanger(COUDE_TENDU, AVANT_LES_PECTORAUX, part);
    return {
      ...appui,
      bras: replier(BRAS_LE_LONG_DU_DOSSIER, flexion, prises(part), A_COTE_DU_BUSTE),
    };
  }, FLECHIR);
};

export const VENTRAL: Triplet = [0, 0.8, -0.2];
export const SUR_LE_VENTRE: Appui = {
  bassin: VENTRAL,
  penche: 48,
  tete: -24,
  jambe: { pied: [0.18, 0, -0.56], talon: 40, genou: [0.1, 0, 1] },
};
export const PUPITRE: Decor[] = [
  TABOURET,
  {
    type: 'banc',
    de: [0, 0.83, 0.264],
    a: [0, 0.685, 0.484],
    largeur: 0.56,
    dossier: true,
    pourLesBras: true,
  },
  { type: 'tige', de: [0, 0.74, 0.37], a: [0, 0, 0.37], rayon: 0.03 },
];
export const AU_PUPITRE: Appui = {
  ...assis(),
  penche: 20,
  dos: 14,
  tete: -22,
  omoplates: -18,
  jambe: { pied: [0.3, 0, 0.38], ouverture: 18, genou: [0.5, 0.6, 0.6] },
};
export const SUR_LE_PUPITRE: Triplet = [-0.04, -0.55, 0.83];

export const BANC_BAS: Decor = { type: 'banc', de: [0, 0.37, 0.2], a: [0, 0.37, -0.5] };
export const COUDE_SUR_LA_CUISSE: Appui = {
  ...assis({ bassin: [0, 0.488, 0] }),
  penche: 34,
  dos: 36,
  flanc: -18,
  torsion: -10,
  tete: -8,
  regard: 12,
  oreille: 8,
  jambe: { pied: [0.26, 0, 0.42], ouverture: 22, genou: [0.7, 0.6, 0.7] },
};
const LE_LONG_DU_MOLLET: Prises = (part) => [
  selon(part, 0.45, 0.95, 1, 1),
  0,
  selon(part, 0.9, 0.3, 0, 0),
];
export const MAIN_SUR_LA_CUISSE: Bras = {
  main: [0.29, 0.64, 0.29],
  coude: [1, 0.3, 0],
  paume: [-0.2, -0.45, 0.9],
};

function zottman(): Cle[] {
  const lever =
    (prise: Triplet) =>
    (part: number): Pose =>
      debout({ bras: replier(coudeAuCorps(), flexionA(part), prise) });
  const [paumeDessus, paumeDessous] = [lever(SUPINATION), lever(PRONATION)];
  return [
    { duree: 0.45, pause: 0.1, effort: 'passage', pose: paumeDessus(0) },
    {
      duree: 1.1,
      pause: 0.1,
      effort: 'concentrique',
      par: jalonner(paumeDessus),
      pose: paumeDessus(1),
    },
    {
      duree: 0.5,
      effort: 'passage',
      par: [{ part: 0.5, pose: lever([0, 1, -0.5])(1) }],
      pose: paumeDessous(1),
    },
    {
      duree: 2.2,
      pause: 0.1,
      effort: 'excentrique',
      par: jalonner((part) => paumeDessous(1 - part)),
      pose: paumeDessous(0),
    },
  ];
}

function marteauCroise(): Cle[] {
  const bas = replier(coudeAuCorps(), COUDE_TENDU, POUCES_DEVANT);
  const enTravers = (part: number): Bras =>
    replier(
      [0.13, -1, 0.04 + 0.12 * part],
      melanger(COUDE_TENDU, 122, part),
      melangerLesAxes(POUCES_DEVANT, [0.2, 1, -0.4], part),
      [-0.75, 0, 1],
    );
  const gauche = (part: number) => debout({ bras: enTravers(part), brasDroit: bas });
  const droite = (part: number) => debout({ bras: bas, brasDroit: enTravers(part) });
  return [gauche, droite].flatMap<Cle>((cote) => [
    { duree: 1.1, pause: 0.2, effort: 'concentrique', par: jalonner(cote), pose: cote(1) },
    {
      duree: 1.6,
      pause: 0.15,
      effort: 'excentrique',
      par: jalonner((part) => cote(1 - part)),
      pose: cote(0),
    },
  ]);
}

const curlTraine = (part: number): Pose => ({
  ...DERRIERE_LA_BARRE,
  bras: {
    main: [0.27, melanger(0.86, 1.24, part), selon(part, 0.115, 0.135, 0.145, 0.14)],
    coude: [0.25, -0.35 + 0.2 * part, -1],
    prise: SUPINATION,
  },
});

interface Extension extends Partial<Omit<Charniere, 'ecart' | 'prise'>> {
  ferme: number;
  ouvert?: number;
  ecart?: number | [number, number];
  prise?: Triplet | 'neutre';
}

const enFinDeCourse = (ecart: Extension['ecart'], part: number): number | undefined =>
  Array.isArray(ecart) ? melanger(ecart[0], ecart[1], part ** 2) : ecart;

export const etendre = (
  appui: Appui,
  { ferme, ouvert = 3, bras = [0, -1, 0], vers = DEVANT, ecart, prise }: Extension,
  autre?: Bras,
  tempo: Repetition = ETENDRE,
): Cle[] =>
  repeter((part) => {
    const flexion = melanger(ferme, ouvert, part);
    return {
      ...appui,
      bras: plierLeCoude(appui, {
        bras,
        flexion,
        vers,
        ecart: enFinDeCourse(ecart, part),
        prise: prise === 'neutre' ? pouceNeutre(bras, flexion, vers) : prise,
      }),
      ...(autre && { brasDroit: autre }),
    };
  }, tempo);

const FACE_A_LA_POULIE: Appui = { ...enCharniere(14, { tibia: 5 }), dos: -3, tete: -8 };
export const LE_LONG_DES_COTES: Triplet = [0.05, -1, 0.02];
export const A_COTE_DE_LA_TETE: Triplet = [-0.04, 1, 0.12];
const COUDES_SERRES: Triplet = [-0.2, 1, 0.12];
const COUDES_AUX_COTES: Appui = { ...enCharniere(16, { tibia: 7 }), dos: -3, tete: -8 };
const COUDE_DEVANT_LES_COTES: Triplet = [0.03, -1, 0.2];
const COUDE_PRES_DES_COTES: Triplet = [0.03, -1, 0.18];
const POULIE_DEVANT_LE_VISAGE: Triplet = [0, 2.1, 0.56];
const SUR_L_ETRIER: Triplet = [-0.8, 0.6, 0.1];
const LE_DOS_A_LA_POULIE: Appui = fendu(24, { bassin: [0, 0.862, 0.02], dos: -4 });

const auFront = (dossier: Dossier, ecart: number, prise: Extension['prise'] = PRONATION): Cle[] => {
  const pose = installer(dossier, { pont: dossier === DECLINE ? 6 : 12, omoplates: 2 });
  return etendre(
    pose,
    {
      ferme: 104,
      ouvert: 4,
      bras: [-0.04, 1, -0.24],
      vers: [0, -0.24, -1],
      ecart,
      prise,
    },
    undefined,
    { ...ETENDRE, retour: 1.9 },
  );
};

export const PENCHE_EN_AVANT: Appui = { ...enCharniere(66, { tibia: 8 }), dos: -4, tete: -16 };

export const BRAS = differer({
  curl: () => ({
    porte: 'mains',
    azimut: 38,
    cles: flechirLibre(DEBOUT_GAINE, EN_TOURNANT),
    pourLaStatue: selonLesCoudes(CURL_AUX_HALTERES, DEBOUT, MONTER_PUIS_FREINER),
  }),
  curlBarre: () => ({
    porte: 'mains',
    azimut: 50,
    disques: PETITS_DISQUES,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.29, EN_SUPINATION),
  }),
  curlSerre: () => ({
    porte: 'mains',
    azimut: 50,
    disques: PETITS_DISQUES,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.18, EN_SUPINATION),
  }),
  curlMarteau: () => ({
    porte: 'mains',
    ancre: [0, 0.12, 0.62],
    azimut: 38,
    cles: flechirLibre(DEBOUT_GAINE, EN_MARTEAU),
    pourLaStatue: selonLesCoudes(CURL_MARTEAU, DEBOUT, MONTER_PUIS_FREINER),
  }),
  curlBarreCoudee: () => ({
    porte: 'mains',
    azimut: 50,
    disques: PETITS_DISQUES,
    barreCoudee: true,
    cles: flechirDevantSoi(DERRIERE_LA_BARRE, 0.24, enDemiSupination),
    pourLaStatue: selonLesCoudesDevantLesCuisses(
      CURL_A_LA_BARRE_COUDEE,
      DEBOUT,
      MONTER_PUIS_FREINER,
    ),
  }),
  curlMarteauCorde: () => ({
    porte: 'mains',
    ancre: POULIE_AU_SOL,
    attelage: 'corde',
    azimut: 50,
    cles: flechirDevantSoi(DERRIERE_LA_BARRE, 0.215, (flexion, bras) =>
      pouceNeutre(bras, flexion, DEVANT),
    ),
    pourLaStatue: selonLesCoudesDevantLesCuisses(
      CURL_A_LA_CORDE,
      avecLaCorde(FACE_A_LA_POULIE_AU_SOL),
      MONTER_PUIS_FREINER,
    ),
  }),
  curlInverse: () => ({
    porte: 'mains',
    ancre: [0, 0.12, 0.62],
    azimut: 50,
    disques: PETITS_DISQUES,
    cles: tenirUneBarre(DERRIERE_LA_BARRE, 0.27, EN_PRONATION),
  }),
  curlPoulie: () => ({
    porte: 'mains',
    azimut: 54,
    ancre: POULIE_AU_SOL,
    attelage: 'barre',
    cles: flechirDevantSoi(DERRIERE_LA_BARRE, 0.24, () => SUPINATION),
    pourLaStatue: selonLesCoudesDevantLesCuisses(
      CURL_A_LA_POULIE,
      FACE_A_LA_POULIE_AU_SOL,
      MONTER_PUIS_FREINER,
    ),
  }),
  curlIncline: () => ({
    porte: 'mains',
    azimut: 56,
    decor: dessiner(A_CINQUANTE_DU_SOL),
    cles: flechirIncline(EN_TOURNANT),
    pourLaStatue: selonLesCoudesAdosse(
      CURL_AUX_HALTERES,
      A_CINQUANTE_DU_SOL,
      AVEC_UNE_PAUSE_EN_HAUT,
    ),
  }),
  curlInclineMarteau: () => ({
    porte: 'mains',
    azimut: 56,
    decor: dessiner(A_CINQUANTE_DU_SOL),
    cles: flechirIncline(EN_MARTEAU),
    pourLaStatue: selonLesCoudesAdosse(CURL_MARTEAU, A_CINQUANTE_DU_SOL, AVEC_UNE_PAUSE_EN_HAUT),
  }),
  curlPupitre: () => ({
    porte: 'mains',
    ancre: [0, 0.15, 1.2],
    pivot: [0.45, 0.9, 0.34],
    leviers: { forme: 'sagittal' },
    azimut: 60,
    disques: 0.13,
    decor: PUPITRE,
    cles: tenirUneBarre(AU_PUPITRE, 0.2, EN_SUPINATION, { bras: SUR_LE_PUPITRE }, 119),
    pourLaStatue: selonLesCoudesAuPupitre(CURL_AU_PUPITRE, TABOURET, MONTER_PUIS_FREINER),
  }),
  curlAssis: () => ({
    porte: 'mains',
    azimut: 40,
    decor: dessiner(ASSISE_DROITE),
    cles: flechirLibre(ASSIS_ADOSSE, EN_TOURNANT),
  }),
  curlInterieurAssis: () => ({
    porte: 'mains',
    azimut: 25,
    decor: dessiner(ADOSSE_PRESQUE_DROIT),
    cles: repeter((part) => ({ ...ASSIS_ADOSSE, bras: ouvertVersLExterieur(part) }), FLECHIR),
    pourLaStatue: selonLesCoudesAdosse(
      CURL_INTERIEUR,
      ADOSSE_PRESQUE_DROIT,
      AVEC_UNE_PAUSE_EN_HAUT,
    ),
  }),
  curlInterieur: () => ({
    porte: 'mains',
    azimut: 25,
    cles: repeter((part) => ({ ...DEBOUT_GAINE, bras: ouvertVersLExterieur(part) }), FLECHIR),
  }),
  curlConcentration: () => ({
    porte: 'mains',
    azimut: 30,
    coudesSurLaCuisse: ['G'],
    decor: [BANC_BAS],
    cles: flechirLibre(
      COUDE_SUR_LA_CUISSE,
      LE_LONG_DU_MOLLET,
      () => [0.02, -1, 0.2],
      MAIN_SUR_LA_CUISSE,
    ),
  }),
  curlZottman: () => ({ porte: 'mains', azimut: 38, cles: zottman() }),
  curlUnBras: () => ({
    porte: 'mains',
    azimut: 38,
    ancre: [0.24, 0.12, 0.62],
    ancreUnique: true,
    cles: flechirLibre(DEBOUT_GAINE, EN_SUPINATION, coudeAuCorps, MAIN_LIBRE),
  }),
  curlMarteauUnBras: () => ({
    porte: 'mains',
    azimut: 38,
    cles: flechirLibre(DEBOUT_GAINE, EN_MARTEAU, coudeAuCorps, MAIN_LIBRE),
  }),
  curlMarteauCroise: () => ({ porte: 'mains', azimut: 28, cles: marteauCroise() }),
  curlPouliesHautes: () => ({
    porte: 'jointes',
    azimut: 18,
    ancre: [1.25, 1.75, 0],
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        bras: replier([1, 0.03, 0.08], melanger(6, 132, part), EN_ARRIERE, [0, 1, 0.12]),
      }),
      FLECHIR,
    ),
  }),
  curlBayesien: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: [0.24, 0.12, -0.95],
    ancreUnique: true,
    cles: flechirLibre(
      { ...FENDU, bassin: [0, 0.885, -0.04], penche: 6, tete: -4 },
      EN_SUPINATION,
      (part) => [0.11, -1, -0.44 + 0.1 * part],
      MAIN_LIBRE,
    ),
  }),
  curlTraine: () => ({
    porte: 'mains',
    azimut: 66,
    disques: PETITS_DISQUES,
    cles: repeter(curlTraine, FLECHIR),
  }),
  curlAraignee: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: [bancVentral(VENTRAL, 48)],
    cles: tenirUneBarre(SUR_LE_VENTRE, 0.24, EN_SUPINATION, { bras: [0, -1, 0.06] }, 122),
  }),
  curlInclineVentral: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [bancVentral(VENTRAL, 48)],
    cles: flechirLibre(SUR_LE_VENTRE, EN_MARTEAU, () => [0.02, -1, 0.06]),
  }),
  extensionPoulie: () => ({
    porte: 'mains',
    azimut: 56,
    ancre: [0, 2.1, 0.5],
    cles: etendre(FACE_A_LA_POULIE, {
      ferme: 112,
      bras: LE_LONG_DES_COTES,
      ecart: 0.17,
      prise: PRONATION,
    }),
  }),
  extensionPoulieCorde: () => ({
    porte: 'mains',
    azimut: 56,
    ancre: POULIE_DEVANT_LE_VISAGE,
    attelage: 'corde',
    cles: etendre(COUDES_AUX_COTES, {
      ferme: 108,
      ouvert: 2,
      bras: COUDE_DEVANT_LES_COTES,
      ecart: [0.075, 0.23],
      prise: 'neutre',
    }),
    pourLaStatue: selonLesCoudesDevantLesCuisses(
      EXTENSION_A_LA_CORDE,
      avecLaCorde(SOUS_LA_POULIE_HAUTE),
      SANS_ELAN_NI_PAUSE,
    ),
  }),
  extensionPoulieEtrier: () => ({
    porte: 'mains',
    azimut: 56,
    ancre: POULIE_DEVANT_LE_VISAGE,
    attelage: 'etrier',
    cles: etendre(COUDES_AUX_COTES, {
      ferme: 103,
      ouvert: 2,
      bras: COUDE_PRES_DES_COTES,
      ecart: 0.14,
      prise: SUR_L_ETRIER,
    }),
    pourLaStatue: selonLesCoudesDevantLesCuisses(
      EXTENSION_AU_V,
      avecLEtrier(SOUS_LA_POULIE_HAUTE),
      SANS_ELAN_NI_PAUSE,
    ),
  }),
  extensionPoulieInversee: () => ({
    porte: 'mains',
    azimut: 56,
    ancre: [0, 2.1, 0.5],
    cles: etendre(FACE_A_LA_POULIE, {
      ferme: 108,
      bras: COUDE_PRES_DES_COTES,
      ecart: 0.17,
      prise: SUPINATION,
    }),
  }),
  extensionPoulieUnBras: () => ({
    porte: 'mains',
    azimut: 56,
    ancre: [0.18, 2.1, 0.5],
    ancreUnique: true,
    cles: etendre(
      FACE_A_LA_POULIE,
      { ferme: 112, bras: LE_LONG_DES_COTES, prise: [0, 0.8, 0.6] },
      MAIN_LIBRE,
    ),
  }),
  extensionNuque: () => ({
    porte: 'jointes',
    azimut: 62,
    cles: etendre(DEBOUT_GAINE, {
      ferme: 122,
      bras: COUDES_SERRES,
      vers: EN_ARRIERE,
      ecart: 0.05,
      prise: EN_ARRIERE,
    }),
  }),
  extensionNuqueAssise: () => ({
    porte: 'jointes',
    azimut: 60,
    decor: [TABOURET],
    cles: etendre(assis({ dos: -3 }), {
      ferme: 122,
      bras: COUDES_SERRES,
      vers: EN_ARRIERE,
      ecart: 0.05,
      prise: EN_ARRIERE,
    }),
  }),
  extensionNuqueBarre: () => ({
    porte: 'mains',
    azimut: 62,
    disques: 0.13,
    cles: etendre(DEBOUT_GAINE, {
      ferme: 118,
      bras: A_COTE_DE_LA_TETE,
      vers: EN_ARRIERE,
      ecart: 0.17,
      prise: PRONATION,
    }),
  }),
  extensionNuqueUnBras: () => ({
    porte: 'mains',
    azimut: 56,
    cles: etendre(
      DEBOUT_GAINE,
      {
        ferme: 124,
        bras: [0.02, 1, 0.08],
        vers: [-0.55, 0, -1],
        prise: [0.3, 0, -1],
      },
      MAIN_LIBRE,
    ),
  }),
  extensionNuqueCorde: () => ({
    porte: 'mains',
    azimut: 70,
    ancre: [0, 0.14, -0.95],
    attelage: 'corde',
    cles: etendre(LE_DOS_A_LA_POULIE, {
      ferme: 138,
      ouvert: 3,
      bras: pencherAvec([-0.1, 1, 0.14], 20),
      vers: pencherAvec(EN_ARRIERE, 20),
      ecart: [0.08, 0.15],
      prise: 'neutre',
    }),
    pourLaStatue: selonLesCoudes(
      EXTENSION_AU_DESSUS_DE_LA_TETE,
      DOS_A_LA_POULIE,
      SANS_ELAN_NI_PAUSE,
    ),
  }),
  barreAuFront: () => ({
    porte: 'mains',
    ancre: [0, 0.5, -1.75],
    azimut: 66,
    disques: 0.13,
    decor: dessiner(PLAT),
    cles: auFront(PLAT, 0.18),
  }),
  barreAuFrontDecline: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    decor: dessiner(DECLINE),
    cles: auFront(DECLINE, 0.18),
  }),
  barreAuFrontIncline: () => ({
    porte: 'mains',
    azimut: 66,
    disques: 0.13,
    ancre: [0, 0.2, -1.4],
    decor: dessiner(INCLINE),
    cles: auFront(INCLINE, 0.18),
  }),
  haltereAuFront: () => ({
    porte: 'mains',
    azimut: 66,
    decor: dessiner(PLAT),
    cles: auFront(PLAT, 0.22, 'neutre'),
  }),
  kickback: () => ({
    porte: 'mains',
    ancre: [0.12, 0.35, 0.95],
    azimut: 70,
    cles: repeter(
      (part) => ({
        ...PENCHE_EN_AVANT,
        bras: replier(
          [0.06, 0.06, -1],
          melanger(92, 4, part),
          melangerLesAxes(POUCES_DEVANT, [0, -1, 0], part),
          [0, -1, 0],
        ),
      }),
      ETENDRE,
    ),
  }),
});
