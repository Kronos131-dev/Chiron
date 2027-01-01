import { Chaleurs } from '../../../../shared/statue';
import { differer } from '../differe';
import { Cle, Decor, Geste, SurLaStatue } from '../geste';
import { Bras, DU_POIGNET_A_LA_PRISE, duPoignetALaCharge, Jambe, Pose, Triplet } from '../pose';
import { Banc, planDe } from '../sellerie';
import type { AuFilDuGeste, ReleveDuDeveloppe } from '../developper';
import { TETE_D_HALTERE } from '../accessoires';
import { developper } from '../developper';
import { type ReleveDeLaBarre, developperLaBarre } from '../developper-la-barre';
import type { Sellerie } from '../sur-le-banc';
import {
  BRAS_TENDU,
  Repetition,
  Sagittal,
  jambesParalleles,
  melanger,
  repeter,
  resoudre,
  selon,
  surLeThorax,
  EN_DEGRES,
} from './appuis';
import {
  PAUMES_FACE_A_FACE,
  POIGNET_SOUS_LA_CHARGE,
  PRONATION,
  VERROUILLE,
  lEpaule,
  melangerLesAxes,
} from './membres';
import {
  COUCHE_A_PONTAGE_MARQUE,
  COUCHE_AUX_HALTERES,
  COUCHE_GUIDE,
  COUCHE_GUIDE_SERRE,
  COUCHE_PRISE_LARGE,
  COUCHE_PRISE_SERREE,
  DECLINE_A_LA_BARRE,
  DECLINE_GUIDE,
  DECLINE_PRISE_LARGE,
  INCLINE_A_LA_BARRE,
  INCLINE_AUX_HALTERES,
  INCLINE_GUIDE,
} from './releves';

const DEMI_SELLERIE = 0.035;
const FESSIER: Sagittal = [-0.05, -0.104];
const HAUT_DU_DOS: Sagittal = [0.12, -0.134];
const OCCIPUT: Sagittal = [0.1, -0.09];
const DU_THORAX_AU_COU: Sagittal = [0.2542, 0.0194];
const DU_COU_A_LA_TETE: Sagittal = [0.0993, 0.0435];
const HAUTEUR_DE_L_ASSISE = 0.435;
const NUQUE_DECOLLEE = 30;
const EPAULES_BASSES = -7;
const OMOPLATES_SERREES = 15;
const SOUS_LE_BASSIN_DROIT = 0.08;
const SOUS_LE_BASSIN_PAR_DEGRE = 0.00053;

export interface Dossier {
  penche: number;
  pied: Triplet;
  longueur: number;
  largeur?: number;
}

// WHY: assis droit, on repose sur les ischions, au plus bas du bassin. Penché en arrière, on roule sur
// le fessier, plus épais : le bassin remonte de deux centimètres et demi.
export const assisA = (hauteur: number, penche = 0): number =>
  hauteur + SOUS_LE_BASSIN_DROIT + SOUS_LE_BASSIN_PAR_DEGRE * Math.abs(penche);

const tournerVers = ([haut, devant]: Sagittal, degres: number): Sagittal => {
  const angle = degres / EN_DEGRES;
  return [
    haut * Math.cos(angle) - devant * Math.sin(angle),
    haut * Math.sin(angle) + devant * Math.cos(angle),
  ];
};

const ajouter = (a: Sagittal, b: Sagittal): Sagittal => [a[0] + b[0], a[1] + b[1]];

export const PLAT: Dossier = { penche: 90, pied: [0, 0.4, 0.2], longueur: 1.2 };
export const INCLINE: Dossier = { penche: 58, pied: [0, 0.42, -0.13], longueur: 0.92 };
export const INCLINE_A_TRENTE: Dossier = { ...INCLINE, penche: 60 };
export const TRES_INCLINE: Dossier = { penche: 42, pied: [0, 0.42, -0.13], longueur: 0.9 };
export const DECLINE: Dossier = { penche: 105, pied: [0, 0.5, 0.18], longueur: 1.12 };
export const AU_SOL: Dossier = { penche: 90, pied: [0, -DEMI_SELLERIE, 0.2], longueur: 0 };

export function dessiner({ penche, pied, longueur, largeur }: Dossier): Decor[] {
  if (!longueur) return [];
  const angle = penche / EN_DEGRES;
  const bout: Triplet = [
    0,
    pied[1] + longueur * Math.cos(angle),
    pied[2] - longueur * Math.sin(angle),
  ];
  const banc: Decor = { type: 'banc', de: pied, a: bout };
  if (penche > 95) return [banc, { type: 'boudin', membre: 'chevilles', devant: 0.085 }];
  if (penche >= 80) return [banc];
  return [
    { type: 'banc', de: [0, 0.4, 0.24], a: [0, 0.4, -0.14] },
    { type: 'banc', de: pied, a: bout, dossier: true, ...(largeur && { largeur }) },
  ];
}

const enHauteur = ([haut, devant]: Sagittal, { penche, pied }: Dossier): number => {
  const angle = penche / EN_DEGRES;
  return (haut - pied[1]) * Math.sin(angle) + (devant - pied[2]) * Math.cos(angle) - DEMI_SELLERIE;
};

const surLeBassin = (pose: Pick<Pose, 'bassin' | 'penche'>, point: Sagittal): Sagittal =>
  ajouter([pose.bassin[1], pose.bassin[2]], tournerVers(point, pose.penche ?? 0));

const surLaTete = (pose: Pick<Pose, 'bassin' | 'penche' | 'dos' | 'tete'>): Sagittal => {
  const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
  const cou = surLeThorax(pose, DU_THORAX_AU_COU);
  const tete = ajouter(cou, tournerVers(DU_COU_A_LA_TETE, buste + (pose.tete ?? 0) / 2));
  return ajouter(tete, tournerVers(OCCIPUT, buste + (pose.tete ?? 0)));
};

export interface Couchage {
  pont?: number;
  recul?: number;
  jambe?: Jambe;
  jambeDroite?: Jambe;
  omoplates?: number;
}

const ECART_DES_PIEDS = 0.235;
const TIBIA_DU_LEG_DRIVE = 19;
const TIBIA_SUR_L_INCLINE = 9;

export const JAMBES_ACCROCHEES: Jambe = { cuisse: [0.16, 0.24, 1], tibia: [0, -1, 0.06] };
export const JAMBES_PLIEES_AU_SOL: Jambe = {
  pied: [0.15, 0, 0.42],
  ouverture: 8,
  genou: [0.1, 1, 0.3],
};

const jambesSelon = (dossier: Dossier, bassin: Triplet): Jambe => {
  if (dossier === DECLINE) return JAMBES_ACCROCHEES;
  if (dossier === AU_SOL) return JAMBES_PLIEES_AU_SOL;
  const tibia = dossier === PLAT ? TIBIA_DU_LEG_DRIVE : TIBIA_SUR_L_INCLINE;
  return jambesParalleles([0, bassin[1], 0], ECART_DES_PIEDS, tibia);
};

// WHY: le pont ne se décrète pas, il se construit. Les fessiers et le haut du dos touchent la
// sellerie, les lombaires s'en écartent : l'inclinaison du bassin est la seule qui le permet.
export function installer(
  dossier: Dossier,
  { pont = 14, recul = 0, jambe, jambeDroite, omoplates = 6 }: Couchage = {},
): Omit<Pose, 'bras'> {
  const posee = { bassin: [0, 1, 0] as Triplet, dos: -pont };
  const penche = resoudre(
    (degres) =>
      enHauteur(surLeBassin({ ...posee, penche: degres }, FESSIER), dossier) -
      enHauteur(surLeThorax({ ...posee, penche: degres }, HAUT_DU_DOS), dossier),
    -dossier.penche - 20,
    -dossier.penche + 45,
  );
  const vide = enHauteur(surLeBassin({ ...posee, penche }, FESSIER), dossier);
  const angle = dossier.penche / EN_DEGRES;
  const assis = dossier.penche < 80;
  const bassin: Triplet = assis
    ? [0, assisA(HAUTEUR_DE_L_ASSISE, penche), 0]
    : [0, 1 - vide / Math.sin(angle), -recul];
  if (assis) {
    bassin[2] =
      -enHauteur(surLeBassin({ bassin: [0, bassin[1], 0], penche }, FESSIER), dossier) /
      Math.cos(angle);
  }
  if (dossier === DECLINE) bassin[1] -= recul / Math.tan(angle);
  const couchee = { bassin, penche, dos: -pont };
  const tete =
    dossier.penche < NUQUE_DECOLLEE
      ? -(penche - pont) * 0.75
      : resoudre((degres) => -enHauteur(surLaTete({ ...couchee, tete: degres }), dossier), -30, 34);
  return {
    ...couchee,
    tete,
    omoplates,
    haussement: EPAULES_BASSES,
    jambe: jambe ?? jambesSelon(dossier, bassin),
    ...(jambeDroite && { jambeDroite }),
  };
}

type Etendue = [enBas: number, enHaut: number];

export interface Developpe extends Couchage {
  dossier?: Dossier;
  ecart?: number | Etendue;
  touche?: Sagittal;
  arrivee?: number;
  crochet?: number;
  coudes?: Triplet;
  prise?: Triplet;
  priseEnBas?: Triplet;
  verticale?: boolean;
  descendu?: number;
  unBras?: Bras;
}

const etendue = (ecart: number | Etendue): Etendue =>
  Array.isArray(ecart) ? ecart : [ecart, ecart];

const SUR_LE_BAS_DES_PECTORAUX: Sagittal = [-0.01, 0.204];

// WHY: main et épaule posées, le coude le plus bas possible est aussi celui qui met l'avant-bras à la
// verticale, donc la charge sur l'os. Cela vaut pour toutes les carrures, sans rien mesurer.
const LE_PLUS_BAS: Triplet = [0, -1, 0];

// WHY: McLaughlin (1984) l'a mesuré chez les meilleurs : la barre quitte le bas des pectoraux en
// reculant vers le visage, puis monte presque droit au-dessus de l'épaule. La descente est plus
// régulière. Les deux chemins ne se superposent pas.
export function presser({
  dossier = PLAT,
  ecart = 0.435,
  touche = SUR_LE_BAS_DES_PECTORAUX,
  arrivee = 0.02,
  crochet = 0.72,
  coudes = [1, -0.35, 0.25],
  prise = PRONATION,
  priseEnBas = prise,
  verticale = false,
  descendu = 0,
  unBras,
  ...couchage
}: Developpe = {}): (part: number, montee?: boolean) => Pose {
  const [enBas, enHaut] = etendue(ecart);
  const auRepos = installer(dossier, { omoplates: OMOPLATES_SERREES, ...couchage });
  const [toucheY, toucheZ] = surLeThorax(auRepos, touche);
  const versLeHaut = Math.cos(((auRepos.penche ?? 0) + (auRepos.dos ?? 0)) / EN_DEGRES);
  const [demiCarrure, epauleY, epauleZ] = lEpaule(auRepos, versLeHaut);
  const hautZ = verticale ? toucheZ : epauleZ + arrivee;
  const brasTendu =
    BRAS_TENDU + duPoignetALaCharge(POIGNET_SOUS_LA_CHARGE).long - DU_POIGNET_A_LA_PRISE;
  const portee = brasTendu ** 2 - (enHaut - demiCarrure) ** 2 - (hautZ - epauleZ) ** 2;
  const hautY = epauleY + Math.sqrt(portee);
  const basY = toucheY - descendu;
  return (part, montee = true) => {
    const versLEpaule = montee
      ? selon(part, 0, (0.4 * crochet) / 0.72, crochet, 0.93, 1)
      : selon(part, 0, 0.34, 0.6, 0.82, 1);
    const main: Triplet = [
      melanger(enBas, enHaut, part ** 3),
      melanger(basY, hautY, part),
      melanger(toucheZ, hautZ, versLEpaule),
    ];
    const bras: Bras = {
      main,
      coude: melangerLesAxes(LE_PLUS_BAS, coudes, part ** 2),
      prise: melangerLesAxes(priseEnBas, prise, part),
      poignet: POIGNET_SOUS_LA_CHARGE,
      ...(part === 1 && VERROUILLE),
    };
    return { ...auRepos, bras, ...(unBras && { brasDroit: unBras }) };
  };
}

export const LEG_DRIVE: Chaleurs = { QUADRICEPS: 0.45, FESSIERS: 0.4, DOS: 0.35 };

export const enPoussant = (
  chemin: (part: number, montee?: boolean) => Pose,
  tempo: Repetition = {},
): Cle[] =>
  repeter(chemin, {
    aller: 1.25,
    retour: 1.8,
    enBas: 0.35,
    enHaut: 0.35,
    parLeRetour: (part) => chemin(part, false),
    paliers: 7,
    ...tempo,
  });

export const PETITS_DISQUES = 0.15;

const surLeBancAvec = (
  developpe: Developpe,
  reste: Partial<Geste> = {},
  tempo: Repetition = {},
): Geste => ({
  porte: 'mains',
  azimut: 68,
  disques: PETITS_DISQUES,
  decor: dessiner(developpe.dossier ?? PLAT),
  cles: enPoussant(presser(developpe), tempo),
  ...reste,
});

const PONT_DE_FORCE = 20;
const TEMPO_DE_FORCE: Repetition = { renfortAller: LEG_DRIVE };
const HALTERES: Developpe = {
  pont: 18,
  ecart: [0.45, 0.24],
  touche: [0.02, 0.2],
  descendu: 0.035,
  crochet: 0.6,
  priseEnBas: [-1, 0, 0.5],
};

const CROCHET_VERS_LE_VISAGE = [0, 0.4, 0.72, 0.93, 1];
const DESCENTE_REGULIERE = [0, 0.34, 0.6, 0.82, 1];

export const sellerieDe = (dossier: Dossier): Sellerie => {
  const bancs = dessiner(dossier).filter((decor): decor is Banc => decor.type === 'banc');
  const plans = bancs.map(planDe);
  return { dossier: plans.at(-1)!, ...(plans.length > 1 && { assise: plans[0] }) };
};

const jambesAccrocheesSur = (dossier: Dossier) =>
  dossier === DECLINE ? JAMBES_ACCROCHEES : undefined;

export const selonLaBarre =
  (releve: ReleveDeLaBarre, dossier: Dossier, tempo: Repetition = {}): SurLaStatue =>
  (squelette) => {
    const accrochees = jambesAccrocheesSur(dossier);
    const poser = developperLaBarre(releve, sellerieDe(dossier), squelette, accrochees);
    const cles = enPoussant(
      (part, montee = true) =>
        poser(part, selon(part, ...(montee ? CROCHET_VERS_LE_VISAGE : DESCENTE_REGULIERE))),
      tempo,
    );
    return { cles };
  };

export const selonLeDeveloppe =
  (releve: ReleveDuDeveloppe, dossier: Dossier, tempo: Repetition = {}): SurLaStatue =>
  (squelette) => {
    const poser: AuFilDuGeste = developper(releve, sellerieDe(dossier), squelette);
    return { cles: enPoussant((part) => poser(part), tempo) };
  };

export const BANCS = differer({
  developpeCouche: () =>
    surLeBancAvec(
      { pont: PONT_DE_FORCE, arrivee: 0.03 },
      { pourLaStatue: selonLaBarre(COUCHE_A_PONTAGE_MARQUE, PLAT, TEMPO_DE_FORCE) },
      TEMPO_DE_FORCE,
    ),
  developpeCoucheLarge: () =>
    surLeBancAvec(
      { pont: PONT_DE_FORCE, ecart: 0.5, touche: [0.02, 0.206] },
      { pourLaStatue: selonLaBarre(COUCHE_PRISE_LARGE, PLAT, TEMPO_DE_FORCE) },
      TEMPO_DE_FORCE,
    ),
  developpeCoucheSerre: () =>
    surLeBancAvec(
      { pont: 22, ecart: 0.26, touche: [-0.035, 0.202], coudes: [0.6, -0.5, 0.8] },
      { pourLaStatue: selonLaBarre(COUCHE_PRISE_SERREE, PLAT) },
    ),
  developpeCoucheHalteres: () =>
    surLeBancAvec(HALTERES, {
      disques: TETE_D_HALTERE.rayon,
      pourLaStatue: selonLeDeveloppe(COUCHE_AUX_HALTERES, PLAT),
    }),
  developpeCoucheGuide: () =>
    surLeBancAvec(
      { pont: 18, touche: [0.05, 0.208], verticale: true },
      { pourLaStatue: selonLaBarre(COUCHE_GUIDE, PLAT) },
    ),
  developpeCoucheSerreGuide: () =>
    surLeBancAvec(
      {
        pont: 16,
        ecart: 0.26,
        touche: [0.02, 0.206],
        coudes: [0.6, -0.5, 0.8],
        verticale: true,
      },
      { pourLaStatue: selonLaBarre(COUCHE_GUIDE_SERRE, PLAT) },
    ),
  developpeIncline: () =>
    surLeBancAvec(
      {
        dossier: INCLINE_A_TRENTE,
        pont: 14,
        touche: [0.115, 0.206],
        arrivee: 0.01,
        crochet: 0.6,
      },
      { azimut: 64, pourLaStatue: selonLaBarre(INCLINE_A_LA_BARRE, INCLINE_A_TRENTE) },
    ),
  developpeInclineRaide: () =>
    surLeBancAvec(
      { dossier: TRES_INCLINE, pont: 10, touche: [0.15, 0.19], arrivee: 0.01, crochet: 0.6 },
      { azimut: 60, pourLaStatue: selonLaBarre(INCLINE_A_LA_BARRE, TRES_INCLINE) },
    ),
  developpeInclineHalteres: () =>
    surLeBancAvec(
      { ...HALTERES, dossier: INCLINE_A_TRENTE, pont: 12, touche: [0.12, 0.19] },
      {
        azimut: 60,
        ancre: [1.05, 0.2, -0.35],
        disques: TETE_D_HALTERE.rayon,
        pourLaStatue: selonLeDeveloppe(INCLINE_AUX_HALTERES, INCLINE_A_TRENTE),
      },
    ),
  developpeInclineGuide: () =>
    surLeBancAvec(
      { dossier: INCLINE_A_TRENTE, pont: 10, touche: [0.17, 0.206], verticale: true },
      { azimut: 64, pourLaStatue: selonLaBarre(INCLINE_GUIDE, INCLINE_A_TRENTE) },
    ),
  developpeDecline: () =>
    surLeBancAvec(
      { dossier: DECLINE, pont: 14, touche: [0.02, 0.206] },
      { pourLaStatue: selonLaBarre(DECLINE_A_LA_BARRE, DECLINE) },
    ),
  developpeDeclineLarge: () =>
    surLeBancAvec(
      { dossier: DECLINE, pont: 14, ecart: 0.5, touche: [0.02, 0.206] },
      { pourLaStatue: selonLaBarre(DECLINE_PRISE_LARGE, DECLINE) },
    ),
  developpeDeclineHalteres: () =>
    surLeBancAvec({
      ...HALTERES,
      dossier: DECLINE,
      pont: 10,
      touche: [0.03, 0.2],
    }),
  developpeDeclineGuide: () =>
    surLeBancAvec(
      { dossier: DECLINE, pont: 10, touche: [0.05, 0.206], verticale: true },
      { pourLaStatue: selonLaBarre(DECLINE_GUIDE, DECLINE) },
    ),
  developpeALaGorge: () =>
    surLeBancAvec({
      pont: 8,
      ecart: 0.5,
      touche: [0.15, 0.17],
      crochet: 0.9,
    }),
  developpeNeutre: () =>
    surLeBancAvec({
      ...HALTERES,
      ecart: [0.34, 0.2],
      touche: [0.0, 0.2],
      coudes: [0.5, -0.4, 0.8],
      prise: PAUMES_FACE_A_FACE,
      priseEnBas: PAUMES_FACE_A_FACE,
    }),
  developpeInclineNeutre: () =>
    surLeBancAvec(
      {
        ...HALTERES,
        dossier: INCLINE,
        pont: 12,
        ecart: [0.34, 0.2],
        touche: [0.07, 0.19],
        coudes: [0.5, -0.4, 0.8],
        prise: PAUMES_FACE_A_FACE,
        priseEnBas: PAUMES_FACE_A_FACE,
      },
      { azimut: 60 },
    ),
});
