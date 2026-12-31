import { differer } from '../differe';
import { Decor, Geste, SurLaStatue } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BRAS_TENDU,
  Charniere,
  Repetition,
  Sagittal,
  enCharniere,
  melanger,
  repeter,
  resoudre,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { assisA } from './bancs';
import {
  BRAS_JUSQU_A_LA_PAUME,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  Tirage,
  avantBrasPendant,
  brasPendants,
  brasVersLAncre,
  dUnBras,
  enTournant,
  lEpaule,
  saisirLaBarre,
  tirerVers,
  versLaPoulie,
} from './membres';
import {
  FENDU,
  MAIN_SUR_LA_HANCHE,
  TABOURET,
  assis,
  bancVentral,
  debout,
  enPlanche,
  renverse,
} from './postures';
import type { Banc } from '../sellerie';
import type { ReleveDuTirage } from '../tirer';
import { DERRIERE_LA_BARRE } from './poussee';
import { ROWING_ASSIS_A_LA_POULIE, ROWING_AUX_HALTERES, ROWING_NEUTRE } from './releves';
import {
  ASSIS_D_APLOMB,
  PENCHE_EN_EQUILIBRE,
  jambesSurLaPlateforme,
  selonLeTirage,
} from './tirants';
import { enchainer } from './variantes';

type Appui = Omit<Pose, 'bras'>;

export const TIRER: Repetition = {
  aller: 1.1,
  retour: 1.8,
  enHaut: 0.35,
  enBas: 0.2,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
const LOMBAIRES_NEUTRES = -4;

export const buste =
  (penche: number, reste: Charniere = {}, tete = -0.28) =>
  (): Appui => ({
    ...enCharniere(penche, { tibia: 9, ecart: 0.15, ouverture: 10, ...reste }),
    dos: LOMBAIRES_NEUTRES,
    tete: penche * tete,
  });

const auNombril: Sagittal = [-0.11, 0.2];

export const rowing = (tirage: Partial<Tirage> & { ecart: number }): ((part: number) => Pose) =>
  tirerVers({
    tronc: buste(52),
    depart: (pose) => brasPendants(pose, tirage.ecart),
    arrivee: auNombril,
    coudes: [0.5, 0.3, -1],
    ...tirage,
  });

// WHY: mains réunies devant le nombril, des avant-bras parallèles feraient entrer les coudes dans le
// ventre. Ils s'ouvrent depuis les mains, juste assez pour frôler les côtes.
export const MAINS_JOINTES_COUDES_AU_LARGE: Triplet = [-0.8, -1, 0.12];
const LE_LONG_DES_COTES: Triplet = [0.12, -1, -0.42];
const COUDES_AU_DESSUS_DU_DOS: Triplet = [0.26, -1, -0.62];

export const auxHalteres = (
  tronc: (part: number) => Appui,
  bras = LE_LONG_DES_COTES,
  ecart = 0.27,
): ((part: number) => Pose) =>
  rowing({
    tronc,
    ecart,
    arrivee: avantBrasPendant(bras),
    prise: POUCES_DEVANT,
  });

// WHY: à la Smith machine la barre ne peut que monter droit. Elle touche le ventre là où son rail
// passe, pas là où l'on voudrait la tirer.
const DEPART_ETIRE = -8;
const BRAS_SOUS_L_EPAULE = -0.45;
const surLeRail =
  (devant: number) =>
  (pose: Appui): Triplet => {
    const [ecart, , rail] = brasPendants({ ...pose, omoplates: DEPART_ETIRE }, 0.34);
    const haut = resoudre((point) => rail - surLeThorax(pose, [point, devant])[1], -0.4, 0.2);
    return [ecart, surLeThorax(pose, [haut, devant])[0], rail];
  };

export const DEPUIS_LE_SOL: Triplet = [0.36, 0.225, 0.14];
export const plierJusquAuSol = (): Appui =>
  saisirLaBarre(
    {
      ...surLesPieds({ tibia: 3, cuisse: 54, ecart: 0.15, ouverture: 10, z: -0.02 }),
      dos: LOMBAIRES_NEUTRES,
      tete: -20,
      omoplates: DEPART_ETIRE,
    },
    DEPUIS_LE_SOL,
  );

const DESSUS_DU_BANC = 0.415;
const GENOU_AU_DESSUS_DU_BANC = 0.055;
const FEMUR = 0.4137;
const MAIN_D_APPUI: Triplet = [0.2, DESSUS_DU_BANC + 0.045, 0.3];

export const surUnGenou = (): Appui =>
  saisirLaBarre(
    {
      bassin: [0, DESSUS_DU_BANC + GENOU_AU_DESSUS_DU_BANC + FEMUR, -0.25],
      dos: LOMBAIRES_NEUTRES,
      tete: -14,
      jambe: { cuisse: [0.02, -1, 0.03], tibia: [0, 0.03, -1], genou: [0, 0, 1] },
      jambeDroite: { pied: [0.3, 0, -0.3], ouverture: 8, genou: [0.2, 0, 1] },
    },
    MAIN_D_APPUI,
    BRAS_JUSQU_A_LA_PAUME - 0.004,
  );

const tirerAGenoux = dUnBras(
  tirerVers({
    tronc: enTournant(surUnGenou, -4, 6),
    depart: (pose) => brasPendants(pose, 0.27),
    arrivee: avantBrasPendant([0.1, -1, -0.5]),
    prise: POUCES_DEVANT,
    coudes: [0.3, 0.3, -1],
    omoplates: [-10, 12],
  }),
  { main: MAIN_D_APPUI, coude: [0.6, 0.2, -1], paume: [0, 0, 1] },
);

export const rowingAuBanc = (part: number): Pose => {
  const { bras, brasDroit, torsion = 0, ...tronc } = tirerAGenoux(part);
  return { ...tronc, torsion: -torsion, bras: brasDroit!, brasDroit: bras };
};

export const FENDU_A_DROITE = { jambe: FENDU.jambeDroite!, jambeDroite: FENDU.jambe };
export const MAIN_SUR_LA_CUISSE_AVANT: Bras = {
  main: [0.13, 0.66, 0.14],
  coude: [1, 0.2, -0.4],
  paume: [0, -0.9, 0.4],
};
export const fenduPenche = (): Appui => ({
  bassin: [0, 0.79, -0.18],
  penche: 58,
  dos: LOMBAIRES_NEUTRES,
  tete: -16,
  ...FENDU_A_DROITE,
});

const SIEGE_DU_ROWING = 0.385;
export const POULIE_BASSE: Triplet = [0, 0.62, 1.4];
const siegeFaceALaPoulie = (hauteur: number): Banc => ({
  type: 'banc',
  de: [0, hauteur, 0.12],
  a: [0, hauteur, -0.55],
});
const PLATEFORME: Decor = { type: 'plateau', incline: 0.49, fixe: true };
const SIEGE_BAS = 0.35;
// WHY: la fiche de l'exercice demande un siège rehaussé de quatre à six pouces.
const SIEGE_REHAUSSE = SIEGE_BAS + 0.12;
export const ROWING_ASSIS: Decor[] = [siegeFaceALaPoulie(SIEGE_BAS), PLATEFORME];
const JAMBES_SUR_LA_PLATEFORME: Jambe = {
  pied: [0.15, 0.27, 0.53],
  talon: -62,
  genou: [0.12, 1, 0.1],
};
// WHY: « le buste reste immobile » : au rowing assis, un dos qui part en arrière tire à la place du dos
// et des bras. Il ne reste que les quelques degrés que donnent la poitrine qui s'ouvre et les omoplates.
export const assisFaceALaPoulie =
  (de: number, a: number) =>
  (part: number): Appui => {
    const penche = melanger(de, a, part);
    return {
      bassin: [0, assisA(SIEGE_DU_ROWING), -0.24],
      penche,
      dos: melanger(1, -3, part),
      tete: -penche * 0.6,
      jambe: JAMBES_SUR_LA_PLATEFORME,
    };
  };
const POIGNEE_D_UN_COTE: Triplet = [0.12, 0.62, 1.4];
export const MAIN_SUR_LA_POIGNEE_LIBRE: Bras = {
  main: [0.27, 0.97, 0.53],
  coude: [0.6, -0.8, 0],
  prise: POUCES_EN_HAUT,
};
const MAIN_SUR_LE_GENOU: Bras = {
  main: [0.17, 0.66, 0.12],
  coude: [1, 0, -0.6],
  paume: [0, -0.6, 0.8],
};

export const POITRINE_CALEE: Decor[] = [
  TABOURET,
  { type: 'banc', de: [0, 0.76, 0.24], a: [0, 1.12, 0.24], dossier: true, contre: 'poitrine' },
];
const AXE_DU_ROWING: Triplet = [0.42, 1.95, 0.42];
export const ramerAuxLeviers = (releve: ReleveDuTirage, axe: Triplet): SurLaStatue =>
  selonLeTirage(releve, ASSIS_D_APLOMB, { type: 'levier', centre: axe }, TIRER);
const LEVIERS: Triplet = [0.28, 1.02, 1.6];
export const caleContreLeCoussin = (): Appui => ({ ...assis(), penche: 1, dos: -3 });
export const contreLeCoussin = (reste: Partial<Tirage> = {}): ((part: number) => Pose) =>
  tirerVers({
    tronc: caleContreLeCoussin,
    depart: (pose) => brasVersLAncre(pose, 0.27, LEVIERS),
    arrivee: [-0.07, 0.1],
    ecart: [0.27, 0.3],
    charge: versLaPoulie(LEVIERS),
    prise: POUCES_EN_HAUT,
    coudes: [0.6, -0.8, 0],
    omoplates: [-10, 14],
    ...reste,
  });

const VENTRAL: Triplet = [0, 0.82, -0.2];
export const surLeVentre = (): Appui => ({
  bassin: VENTRAL,
  penche: 50,
  tete: -12,
  jambe: { pied: [0.18, 0, -0.56], talon: 40, genou: [0.1, 0, 1] },
});

const SOUS_LE_BANC_HAUT = 0.838;
const BANC_HAUT: Decor = { type: 'banc', de: [0, 0.89, -0.72], a: [0, 0.89, 0.62], largeur: 0.26 };
export const surBancHaut = (): Appui => ({
  bassin: [0, 1.055, 0],
  penche: 90,
  dos: -2,
  tete: -12,
  jambe: { cuisse: [0.05, -0.02, -1], tibia: [0, 0.02, -1], genou: [0, -1, 0] },
});

// WHY: poignée serrée au nombril, l'avant-bras passe en diagonale devant les côtes. Le coude finit à
// côté du buste, jamais derrière lui.
const COUDES_DE_CHAQUE_COTE: Triplet = [-0.7, 0.05, 0.72];

export const POULIE_AU_VENTRE: Triplet = [0, 0.95, 1.45];
export const POULIE_AU_VENTRE_A_GAUCHE: Triplet = [0.2, 0.95, 1.45];
export const faceALaPoulie = (): Appui => ({
  ...surLesPieds({ tibia: 12, cuisse: 26, ecart: 0.17, ouverture: 12 }),
  penche: 14,
  dos: -5,
  tete: -5,
});

const HAUTEUR_DU_RACK = 0.93;
const CONTACT_AVEC_LA_BARRE: Sagittal = [0.0, 0.208];

// WHY: le corps reste droit et pivote autour des talons, la barre ne bouge pas. L'angle du haut est
// celui où la poitrine touche la barre, celui du bas est celui où les bras sont tendus.
function sousLaBarre(ecart: number): (part: number) => Pose {
  const enHaut = resoudre(
    (degres) => HAUTEUR_DU_RACK - surLeThorax(renverse(-degres), CONTACT_AVEC_LA_BARRE)[0],
    -89,
    -30,
  );
  const [, z] = surLeThorax(renverse(-enHaut), CONTACT_AVEC_LA_BARRE);
  const main: Triplet = [ecart, HAUTEUR_DU_RACK, z];
  const enBas = resoudre(
    (degres) => {
      const epaule = lEpaule({ ...renverse(-degres), omoplates: DEPART_ETIRE }, BRAS_SOUS_L_EPAULE);
      return Math.hypot(...epaule.map((axe, rang) => axe - main[rang])) - BRAS_TENDU;
    },
    -89,
    enHaut,
  );
  return (part) =>
    tirerVers({
      tronc: () => ({ ...renverse(-melanger(enBas, enHaut, part)), tete: 6 }),
      depart: () => main,
      arrivee: () => main,
      charge: () => [0, 1, 0],
      coudes: [1, -0.8, 0.3],
    })(part);
}

const PLANCHE_HAUTE = enPlanche(0.79, { mains: 0.19, ecart: 0.22 });
const JAMBES_ECARTEES = {
  ...PLANCHE_HAUTE.jambe,
  pied: [0.27, 0, PLANCHE_HAUTE.jambe.pied![2]] as Triplet,
};
const POIGNEE_AU_SOL: Triplet = [0.22, 0.235, 0.48];

const enPlancheTirer =
  (cote: 'gauche' | 'droite') =>
  (part: number): Pose => {
    const {
      bras: tire,
      omoplates,
      torsion = 0,
      ...corps
    } = tirerVers({
      tronc: enTournant(() => ({ ...PLANCHE_HAUTE, jambe: JAMBES_ECARTEES, tete: -12 }), 0, 5),
      depart: () => POIGNEE_AU_SOL,
      arrivee: avantBrasPendant([0.12, -1, -0.45]),
      prise: POUCES_DEVANT,
      coudes: [0.4, 0.2, -1],
      omoplates: [-4, 8],
    })(part);
    const enMouvement: Bras = { ...tire, omoplates };
    const enAppui: Bras = {
      main: POIGNEE_AU_SOL,
      coude: [0.6, 0, -1],
      prise: POUCES_DEVANT,
      omoplates: -4,
    };
    return cote === 'gauche'
      ? { ...corps, torsion, bras: enMouvement, brasDroit: enAppui }
      : { ...corps, torsion: -torsion, bras: enAppui, brasDroit: enMouvement };
  };

export const HAUSSER: Repetition = {
  aller: 0.9,
  retour: 1.5,
  enHaut: 0.7,
  enBas: 0.25,
  paliers: 3,
};
export const hausser =
  (ecart: number, devant: number, prise: Triplet, coude: Triplet = [0.4, 0, -1]) =>
  (part: number): Pose => {
    const { bras: _, ...appui } = debout({
      ...(devant > 0.05 && { bassin: DERRIERE_LA_BARRE.bassin }),
      penche: devant > 0.05 ? 4 : 0,
      haussement: melanger(-5, 17, part),
      omoplates: devant < 0 ? 8 : 2,
      tete: devant > 0.05 ? -4 : 0,
    });
    return { ...appui, bras: { main: brasPendants(appui, ecart, devant), coude, prise } };
  };

export const BANC_SOUS_LES_PIEDS = 0.415;

const ramerFaceALaPoulie = (hauteurDuSiege: number): Geste => {
  const siege = siegeFaceALaPoulie(hauteurDuSiege);
  return {
    porte: 'mains',
    azimut: 62,
    ancre: POULIE_BASSE,
    attelage: 'triangle',
    decor: [siege, PLATEFORME],
    pourLaStatue: selonLeTirage(
      ROWING_ASSIS_A_LA_POULIE,
      jambesSurLaPlateforme(siege, JAMBES_SUR_LA_PLATEFORME),
      { type: 'cable', centre: POULIE_BASSE },
      TIRER,
    ),
    cles: repeter(
      tirerVers({
        tronc: assisFaceALaPoulie(2, -4),
        depart: (pose) => brasVersLAncre(pose, 0.07, POULIE_BASSE),
        arrivee: [-0.05, 0.237],
        ecart: 0.07,
        charge: () => COUDES_DE_CHAQUE_COTE,
        prise: POUCES_EN_HAUT,
        coudes: [0.8, -1, -0.2],
        omoplates: [-11, 14],
      }),
      TIRER,
    ),
  };
};

export const DOS = differer({
  rowingBarre: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(rowing({ ecart: 0.34 }), TIRER),
  }),
  rowingGuide: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(rowing({ ecart: 0.34, arrivee: surLeRail(0.2) }), TIRER),
  }),
  rowingSupination: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(
      rowing({ ecart: 0.27, tronc: buste(48), arrivee: [-0.15, 0.19], prise: SUPINATION }),
      TIRER,
    ),
  }),
  rowingHalteres: () => ({
    porte: 'mains',
    azimut: 60,
    pourLaStatue: selonLeTirage(ROWING_AUX_HALTERES, PENCHE_EN_EQUILIBRE, undefined, TIRER),
    cles: repeter(auxHalteres(buste(76, { tibia: 12 }), COUDES_AU_DESSUS_DU_DOS, 0.31), TIRER),
  }),
  rowingYates: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(
      rowing({
        ecart: 0.27,
        tronc: buste(34, { tibia: 12 }),
        arrivee: [-0.2, 0.185],
        coudes: [0.14, 0.1, -1],
        prise: SUPINATION,
      }),
      TIRER,
    ),
  }),
  rowingPendlay: () => ({
    porte: 'mains',
    azimut: 66,
    cles: repeter(
      rowing({
        ecart: 0.36,
        tronc: plierJusquAuSol,
        depart: () => DEPUIS_LE_SOL,
        arrivee: [0.07, 0.208],
      }),
      { ...TIRER, aller: 0.75, retour: 1.1, enBas: 0.6, enHaut: 0.12, effortAller: 'explosif' },
    ),
  }),
  rowingUnBras: () => ({
    porte: 'mains',
    azimut: -58,
    decor: [{ type: 'banc', de: [0.14, 0.38, 0.5], a: [0.14, 0.38, -0.72], largeur: 0.3 }],
    cles: repeter(rowingAuBanc, TIRER),
  }),
  rowingUnBrasLibre: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(
      dUnBras(
        auxHalteres(enTournant(fenduPenche, -4, 5), [0.1, -1, -0.5]),
        MAIN_SUR_LA_CUISSE_AVANT,
      ),
      TIRER,
    ),
  }),
  rowingLandmine: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0, 0.03, -1.15],
    cles: repeter(
      rowing({
        ecart: 0.07,
        charge: () => MAINS_JOINTES_COUDES_AU_LARGE,
        tronc: buste(50, { ecart: 0.25, ouverture: 16 }),
        arrivee: [-0.1, 0.27],
        coudes: [1, 0.2, -0.5],
        prise: POUCES_DEVANT,
      }),
      TIRER,
    ),
  }),
  rowingDeboutSurBanc: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [{ type: 'banc', de: [0, 0.38, 0.42], a: [0, 0.38, -0.62], largeur: 0.42 }],
    cles: repeter(
      rowing({ ecart: 0.34, tronc: buste(56, { hauteur: BANC_SOUS_LES_PIEDS }) }),
      TIRER,
    ),
  }),
  rowingSurBanc: () => ({
    porte: 'mains',
    azimut: 66,
    decor: [BANC_HAUT],
    cles: repeter(
      rowing({
        ecart: 0.36,
        tronc: surBancHaut,
        arrivee: () => [0.36, SOUS_LE_BANC_HAUT, 0.27],
        coudes: [0.8, 0.3, -0.6],
      }),
      TIRER,
    ),
  }),
  rowingIncline: () => ({
    porte: 'mains',
    azimut: 62,
    decor: [bancVentral(VENTRAL, 50)],
    cles: repeter(auxHalteres(surLeVentre), TIRER),
  }),
  rowingCoudesOuverts: () => ({
    porte: 'mains',
    azimut: 40,
    decor: [bancVentral(VENTRAL, 50)],
    cles: repeter(
      rowing({
        ecart: 0.27,
        tronc: surLeVentre,
        arrivee: avantBrasPendant([1, -0.12, -0.12]),
        coudes: [1, 0.2, -0.2],
        prise: PRONATION,
      }),
      TIRER,
    ),
  }),
  tirageHorizontal: () => ramerFaceALaPoulie(SIEGE_BAS),
  tirageHorizontalSureleve: () => ramerFaceALaPoulie(SIEGE_REHAUSSE),
  tirageHorizontalUnBras: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: POIGNEE_D_UN_COTE,
    ancreUnique: true,
    decor: ROWING_ASSIS,
    cles: repeter(
      dUnBras(
        tirerVers({
          tronc: enTournant(assisFaceALaPoulie(2, -3), -7, 9),
          depart: (appui) => brasVersLAncre(appui, 0.2, POIGNEE_D_UN_COTE),
          arrivee: [-0.14, 0.14],
          ecart: [0.2, 0.27],
          charge: versLaPoulie(POIGNEE_D_UN_COTE),
          prise: POUCES_EN_HAUT,
          coudes: [0.8, -0.6, 0],
          omoplates: [-11, 14],
        }),
        MAIN_SUR_LE_GENOU,
      ),
      TIRER,
    ),
  }),
  rowingPoulieDebout: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: POULIE_AU_VENTRE,
    cles: repeter(
      tirerVers({
        tronc: faceALaPoulie,
        depart: (pose) => brasVersLAncre(pose, 0.2, POULIE_AU_VENTRE),
        arrivee: [-0.13, 0.2],
        ecart: 0.2,
        charge: versLaPoulie(POULIE_AU_VENTRE),
        prise: POUCES_EN_HAUT,
        coudes: [0.8, -0.6, 0],
      }),
      TIRER,
    ),
  }),
  rowingPoulieUnBras: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: POULIE_AU_VENTRE_A_GAUCHE,
    ancreUnique: true,
    cles: repeter(
      dUnBras(
        tirerVers({
          tronc: enTournant(faceALaPoulie, -8, 9),
          depart: (appui) => brasVersLAncre(appui, 0.23, POULIE_AU_VENTRE_A_GAUCHE),
          arrivee: [-0.12, 0.12],
          ecart: [0.23, 0.29],
          charge: versLaPoulie(POULIE_AU_VENTRE_A_GAUCHE),
          prise: PRONATION,
          priseEnFin: POUCES_EN_HAUT,
          coudes: [0.8, -0.6, 0],
          omoplates: [-11, 14],
        }),
        MAIN_SUR_LA_HANCHE,
      ),
      TIRER,
    ),
  }),
  rowingMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: AXE_DU_ROWING,
    leviers: { forme: 'sagittal', colonne: 0.95 },
    decor: POITRINE_CALEE,
    pourLaStatue: ramerAuxLeviers(ROWING_NEUTRE, AXE_DU_ROWING),
    cles: repeter(contreLeCoussin(), TIRER),
  }),
  rowingUnBrasMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: [0.3, 1.95, 0.55],
    decor: POITRINE_CALEE,
    cles: repeter(
      dUnBras(
        contreLeCoussin({ tronc: enTournant(caleContreLeCoussin, -3, 6) }),
        MAIN_SUR_LA_POIGNEE_LIBRE,
      ),
      TIRER,
    ),
  }),
  rowingInverse: () => ({
    azimut: 66,
    decor: [{ type: 'barreFixe', hauteur: HAUTEUR_DU_RACK, z: sousLaBarre(0.36)(0).bras.main![2] }],
    cles: repeter(sousLaBarre(0.36), TIRER),
  }),
  rowingEnPlanche: () => ({
    porte: 'mains',
    azimut: 52,
    cles: [
      ...repeter(enPlancheTirer('gauche'), { ...TIRER, aller: 0.9, retour: 1.1 }),
      ...repeter(enPlancheTirer('droite'), { ...TIRER, aller: 0.9, retour: 1.1 }),
    ],
  }),
  shrug: () => ({
    porte: 'mains',
    sousLesPieds: true,
    azimut: 35,
    cles: repeter(hausser(0.31, 0.02, POUCES_DEVANT), HAUSSER),
  }),
  shrugLevier: () => ({
    porte: 'mains',
    pivot: [0.36, 0.34, -1.05],
    azimut: 50,
    cles: repeter(hausser(0.33, 0.02, POUCES_DEVANT), HAUSSER),
  }),
  shrugBarre: () => ({
    porte: 'mains',
    azimut: 40,
    ancre: [0, 0.1, 0.4],
    cles: repeter(hausser(0.3, 0.138, PRONATION), HAUSSER),
  }),
  shrugArriere: () => ({
    porte: 'mains',
    azimut: 145,
    cles: repeter(hausser(0.29, -0.175, PRONATION), HAUSSER),
  }),
  shrugHexagonal: () => ({
    porte: 'mains',
    azimut: 35,
    cles: repeter(hausser(0.32, 0.03, POUCES_DEVANT), HAUSSER),
  }),
});
