import { differer } from '../differe';
import { ReleveDeLaTraction, seSuspendre } from '../a-la-barre';
import { Decor, Geste, SurLaStatue } from '../geste';
import type { Trajet } from '../tirer';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BRAS_TENDU,
  Repetition,
  Sagittal,
  enCharniere,
  melanger,
  repeter,
  selon,
  surLeThorax,
} from './appuis';
import {
  PAUMES_FACE_A_FACE,
  PRONATION,
  SUPINATION,
  Tirage,
  balancier,
  brasVersLAncre,
  dUnBras,
  enTournant,
  coudeSous,
  lEpaule,
  melangerLesAxes,
  tirerVers,
  versLaPoulie,
  BARRE_EN_Z,
  BARRE_FIXE,
  COUDES_VERS_L_EXTERIEUR,
  HAUTEUR_DE_LA_BARRE,
  pendreA,
} from './membres';
import { TABOURET, assis } from './postures';
import {
  POULIE_LARGE,
  POULIE_NEUTRE,
  POULIE_TRIANGLE,
  ROWING_HAUT,
  TRACTION_EN_PRONATION,
} from './releves';
import { ASSIS_D_APLOMB, selonLeTirage } from './tirants';

type Appui = Omit<Pose, 'bras'>;

const EPAULE_EN_HAUT = -0.6;
export const JAMBES_GAINEES: Jambe = {
  cuisse: [0.04, -1, 0.14],
  tibia: [0, -1, -0.1],
  pointe: [0, -1, 0.35],
};

export const SE_HISSER: Repetition = {
  aller: 1.2,
  retour: 2,
  enBas: 0.45,
  enHaut: 0.3,
  paliers: 7,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};

interface Traction {
  ecart: number;
  prise?: Triplet;
  buste?: number;
  menton?: number;
  recul?: number;
  hauteur?: number;
  contact?: Sagittal;
  reculSuspendu?: number;
  corps?: (part: number) => Partial<Appui>;
}

const suspenduA =
  (buste: number, corps: (part: number) => Partial<Appui>) =>
  (part: number): Appui => ({
    bassin: [0, 0, 0],
    penche: buste * melanger(0.3, 0.6, part),
    dos: buste * melanger(0.2, 0.4, part),
    tete: melanger(4, 6, part),
    omoplates: selon(part, -4, 6, 10, 12),
    haussement: selon(part, 8, -4, -6, -6),
    jambe: JAMBES_GAINEES,
    ...corps(part),
  });

// WHY: quand c'est la poitrine ou la nuque qui vient toucher la barre, la place finale de l'épaule se
// lit sur ce point du buste et non sur la hauteur du menton.
const epauleAuContact = (tronc: Appui, contact: Sagittal): [number, number] => {
  const [, haut, devant] = lEpaule(tronc, EPAULE_EN_HAUT);
  const [touche, avance] = surLeThorax(tronc, contact);
  return [touche - haut, avance - devant];
};

// WHY: la barre ne bouge pas, c'est le corps qui se place sous elle. L'épaule part de la suspension
// bras tendus et finit assez haut pour que le menton passe la barre ; le bassin s'en déduit.
// WHY: tirée droit vers le haut, la tête monterait dans la barre. Le buste s'incline donc en arrière à
// mi-course, le visage passe derrière elle, puis le menton revient au-dessus.
const contourner = (part: number): number => selon(part, 0, 0.05, 0.125, 0.09, 0);
const INCLINAISON_POUR_CONTOURNER = 8;

const DISQUE_A_LA_CEINTURE: Decor[] = [
  ...[1, -1].map<Decor>((cote) => ({
    type: 'tige',
    de: { os: 'bassin', ecart: [cote * 0.12, 0.03, 0.17] },
    a: { os: 'bassin', ecart: [0, -0.32, 0.28] },
    rayon: 0.008,
    matiere: 'acier',
  })),
  {
    type: 'tige',
    de: { os: 'bassin', ecart: [0, -0.46, 0.26] },
    a: { os: 'bassin', ecart: [0, -0.46, 0.3] },
    rayon: 0.16,
    matiere: 'fonte',
  },
];

const COUDES_VERS_L_AVANT: Triplet = [0.35, -0.2, 1];
// WHY: suspendu bras tendus, le pli du coude suit la paume. Paumes vers soi, il regarde devant ; paumes
// vers l'avant, il s'ouvre sur les côtés.
const pliALaSuspension = ([dehors]: Triplet): Triplet =>
  dehors > 0.5 ? COUDES_VERS_L_AVANT : COUDES_VERS_L_EXTERIEUR;

export function seHisser({
  ecart,
  prise = PRONATION,
  buste = -20,
  menton = 0.13,
  recul = 0.2,
  hauteur = HAUTEUR_DE_LA_BARRE,
  contact,
  reculSuspendu = 0.03,
  corps = () => ({}),
}: Traction): (part: number) => Pose {
  const main: Triplet = [ecart, hauteur, BARRE_EN_Z];
  const suspendu = suspenduA(buste, corps);
  const [sousLaBarre, derriereElle] = contact
    ? epauleAuContact(suspendu(1), contact)
    : [menton, recul];
  return (part) => {
    const droit = suspendu(part);
    const tronc = contact
      ? droit
      : {
          ...droit,
          penche: (droit.penche ?? 0) - INCLINAISON_POUR_CONTOURNER * Math.sin(Math.PI * part),
        };
    const [large, haut, devant] = lEpaule(tronc, selon(part, 1, 0.7, 0.2, -0.3, EPAULE_EN_HAUT));
    const suspension = Math.sqrt(BRAS_TENDU ** 2 - (ecart - large) ** 2 - reculSuspendu ** 2);
    const epaule: Triplet = [
      large,
      hauteur - melanger(suspension, sousLaBarre, part),
      BARRE_EN_Z - melanger(reculSuspendu, derriereElle, part) - (contact ? 0 : contourner(part)),
    ];
    const versLaBarre = coudeSous(main, epaule, [0, 1, 0.12]);
    return {
      ...tronc,
      bassin: [0, epaule[1] - haut, epaule[2] - devant],
      bras: {
        main,
        coude: melangerLesAxes(pliALaSuspension(prise), versLaBarre, Math.min(1, part * 2)),
        prise,
      },
    };
  };
}

// WHY: une traction commence ici. Coudes tendus, seules les omoplates s'abaissent : le corps monte de
// quelques centimètres sans qu'aucun bras ne plie.
export const abaisserLesOmoplates = (part: number): Pose =>
  pendreA(
    {
      penche: melanger(-2, -8, part),
      dos: melanger(0, -6, part),
      tete: 4,
      omoplates: melanger(-4, 10, part),
      haussement: melanger(10, -12, part),
      jambe: JAMBES_GAINEES,
    },
    0.42,
    melanger(0.03, 0.09, part),
  );

export const SIEGE_A_BOUDIN: Decor[] = [
  { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.22] },
  { type: 'boudin', membre: 'cuisses' },
];
export const POITRINE_ET_CUISSES_CALEES: Decor[] = [
  ...SIEGE_A_BOUDIN,
  { type: 'banc', de: [0, 0.76, 0.24], a: [0, 1.06, 0.24], dossier: true, contre: 'poitrine' },
];
// WHY: sur les machines Hammer Strength à tirer d'en haut, l'axe des leviers est au-dessus et derrière la
// tête : la main décrit un arc qui part devant soi et revient vers la poitrine.
export const LEVIERS_DERRIERE_LA_TETE: Triplet = [0.42, 1.74, -0.28];
export const TIRER: Repetition = {
  aller: 1.2,
  retour: 1.9,
  enHaut: 0.35,
  enBas: 0.25,
  paliers: 7,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
const DEVANT_LES_GENOUX = 0.62;
export const POULIE_HAUTE: Triplet = [0, 2.35, 0.24];
const SOUS_LA_POULIE: Trajet = { type: 'cable', centre: POULIE_HAUTE };
const HAUT_DU_STERNUM: Sagittal = [0.12, 0.2];

export const assisSousLaPoulie = (part: number): Appui => ({
  ...assis(),
  penche: melanger(-10, -13, part),
  dos: melanger(-5, -8, part),
  tete: melanger(5, 8, part),
});

interface TirageHaut extends Partial<Tirage> {
  ecart: number | [number, number];
}

export const tirerSousLaPoulie = ({ ecart, ...reste }: TirageHaut): ((part: number) => Pose) =>
  tirerVers({
    tronc: assisSousLaPoulie,
    depart: (pose) => brasVersLAncre(pose, Array.isArray(ecart) ? ecart[0] : ecart, POULIE_HAUTE),
    arrivee: HAUT_DU_STERNUM,
    ecart,
    charge: versLaPoulie(POULIE_HAUTE),
    coudes: COUDES_VERS_L_EXTERIEUR,
    omoplates: [-4, 13],
    haussement: [8, -7],
    detour: [0, 0, 0.05],
    ...reste,
  });

export const tirageHaut = (tirage: TirageHaut): Geste => ({
  porte: 'mains',
  azimut: 145,
  ancre: POULIE_HAUTE,
  potence: DEVANT_LES_GENOUX,
  decor: SIEGE_A_BOUDIN,
  cles: repeter(tirerSousLaPoulie(tirage), TIRER),
});

export const MAIN_SUR_LE_BOUDIN: Bras = {
  main: [0.2, 0.705, 0.165],
  coude: [1, 0, -0.6],
  paume: [0, -0.3, 1],
};
const POULIE_D_UN_COTE: Triplet = [0.14, 2.35, 0.2];

const tirerDUnBras = dUnBras(
  tirerSousLaPoulie({
    tronc: enTournant(assisSousLaPoulie, -5, 5),
    ecart: [0.2, 0.24],
    prise: PRONATION,
    priseEnFin: PAUMES_FACE_A_FACE,
    arrivee: [0.15, 0.255],
    depart: (pose) => brasVersLAncre(pose, 0.2, POULIE_D_UN_COTE),
  }),
  MAIN_SUR_LE_BOUDIN,
);

export const NUQUE: Sagittal = [0.27, -0.12];
const POULIE_AU_DESSUS_DE_LA_NUQUE: Triplet = [0, 2.35, -0.02];

const tirerDerriereLaNuque = tirerVers({
  tronc: (part) => ({
    ...assis(),
    penche: melanger(8, 13, part),
    dos: -4,
    tete: melanger(8, 20, part),
  }),
  depart: (pose) => brasVersLAncre(pose, 0.48, POULIE_AU_DESSUS_DE_LA_NUQUE),
  arrivee: NUQUE,
  ecart: 0.48,
  charge: versLaPoulie(POULIE_AU_DESSUS_DE_LA_NUQUE),
  coudes: COUDES_VERS_L_EXTERIEUR,
  omoplates: [0, 14],
  haussement: [8, -4],
  detour: [0, 0, -0.05],
});

const POULIE_DU_PULLOVER: Triplet = [0, 2.1, 0.95];
const COUDES_DEVERROUILLES = 0.5895;

const ramenerBrasTendus = (part: number): Pose => {
  const appui: Appui = {
    ...enCharniere(melanger(28, 15, part), { tibia: 6, ecart: 0.13 }),
    dos: melanger(0, -4, part),
    omoplates: melanger(-4, 8, part),
    haussement: melanger(6, -6, part),
  };
  return {
    ...appui,
    bras: {
      main: balancier(appui, 0.24, melanger(128, 12, part), COUDES_DEVERROUILLES),
      coude: [1, 0.25, -0.25],
      prise: PRONATION,
    },
  };
};

const selonLeReleve =
  (releve: ReleveDeLaTraction): SurLaStatue =>
  (squelette) => ({
    cles: repeter(
      seSuspendre(releve, { hauteur: HAUTEUR_DE_LA_BARRE, z: BARRE_EN_Z }, squelette),
      SE_HISSER,
    ),
  });

export const TIRAGE = differer({
  traction: () => ({
    azimut: 150,
    decor: [BARRE_FIXE],
    cles: repeter(seHisser({ ecart: 0.42 }), SE_HISSER),
    pourLaStatue: selonLeReleve(TRACTION_EN_PRONATION),
  }),
  tractionLestee: () => ({
    azimut: 72,
    decor: [BARRE_FIXE, ...DISQUE_A_LA_CEINTURE],
    cles: repeter(seHisser({ ecart: 0.42 }), SE_HISSER),
    pourLaStatue: selonLeReleve(TRACTION_EN_PRONATION),
  }),
  tractionLarge: () => ({
    azimut: 150,
    decor: [BARRE_FIXE],
    cles: repeter(seHisser({ ecart: 0.55, menton: 0.15 }), SE_HISSER),
  }),
  tractionSupination: () => ({
    azimut: 150,
    decor: [BARRE_FIXE],
    cles: repeter(seHisser({ ecart: 0.24, prise: SUPINATION, buste: -14 }), SE_HISSER),
  }),
  tractionNeutre: () => ({
    azimut: 150,
    decor: [{ type: 'barreFixe', hauteur: HAUTEUR_DE_LA_BARRE, z: BARRE_EN_Z, poignees: 0.24 }],
    cles: repeter(seHisser({ ecart: 0.24, prise: PAUMES_FACE_A_FACE, buste: -16 }), SE_HISSER),
  }),
  tractionAssistee: () => ({
    azimut: 32,
    decor: [BARRE_FIXE, { type: 'assistance', hauteur: HAUTEUR_DE_LA_BARRE }],
    cles: repeter(seHisser({ ecart: 0.42 }), SE_HISSER),
  }),
  tractionScapulaire: () => ({
    azimut: 150,
    decor: [BARRE_FIXE],
    cles: repeter(abaisserLesOmoplates, {
      aller: 0.9,
      retour: 1.3,
      enBas: 0.3,
      enHaut: 0.7,
      paliers: 3,
    }),
  }),
  suspension: () => ({
    azimut: 32,
    decor: [BARRE_FIXE],
    cles: [{ duree: 1, pose: seHisser({ ecart: 0.42 })(0) }],
  }),
  tirageVertical: () => ({
    ...tirageHaut({ ecart: 0.46 }),
    attelage: 'barre',
    pourLaStatue: selonLeTirage(POULIE_LARGE, ASSIS_D_APLOMB, SOUS_LA_POULIE, TIRER),
  }),
  tirageVerticalSerre: () =>
    tirageHaut({
      ecart: 0.2,
      prise: SUPINATION,
      arrivee: [0.08, 0.205],
      coudes: [0.6, -0.5, 0.8],
    }),
  tirageSerre: () => tirageHaut({ ecart: 0.2, coudes: [0.8, -0.5, 0.6] }),
  tirageNeutre: () => ({
    ...tirageHaut({
      ecart: 0.2,
      prise: PAUMES_FACE_A_FACE,
      arrivee: [0.118, 0.232],
      coudes: [0.8, -0.4, 0.7],
      charge: () => [-0.3, 0.8, 0.5],
    }),
    attelage: 'poignees',
    pourLaStatue: selonLeTirage(POULIE_NEUTRE, ASSIS_D_APLOMB, SOUS_LA_POULIE, TIRER),
  }),
  tirageTriangle: () => ({
    ...tirageHaut({
      ecart: 0.076,
      prise: PAUMES_FACE_A_FACE,
      arrivee: [0.105, 0.272],
      coudes: [1, 0.1, 0.4],
      charge: () => [-0.75, 0.95, 0.6],
    }),
    attelage: 'triangle',
    pourLaStatue: selonLeTirage(POULIE_TRIANGLE, ASSIS_D_APLOMB, SOUS_LA_POULIE, TIRER),
  }),
  tirageNuque: () => ({
    porte: 'mains',
    azimut: 145,
    ancre: POULIE_AU_DESSUS_DE_LA_NUQUE,
    sansColonne: true,
    decor: SIEGE_A_BOUDIN,
    cles: repeter(tirerDerriereLaNuque, TIRER),
  }),
  tirageUnBras: () => ({
    porte: 'mains',
    azimut: 145,
    ancre: POULIE_D_UN_COTE,
    ancreUnique: true,
    decor: SIEGE_A_BOUDIN,
    cles: repeter(tirerDUnBras, TIRER),
  }),
  rowingHautMachine: () => ({
    porte: 'mains',
    azimut: 140,
    pivot: LEVIERS_DERRIERE_LA_TETE,
    leviers: { forme: 'sagittal', colonne: -0.8 },
    decor: POITRINE_ET_CUISSES_CALEES,
    pourLaStatue: selonLeTirage(
      ROWING_HAUT,
      ASSIS_D_APLOMB,
      { type: 'levier', centre: LEVIERS_DERRIERE_LA_TETE },
      TIRER,
    ),
    cles: repeter(
      tirerVers({
        tronc: (part) => ({ ...assis(), penche: 1, dos: melanger(-1, -4, part), tete: -4 }),
        depart: (pose) => brasVersLAncre(pose, 0.34, [0, 2.3, 1.05]),
        arrivee: [0.0, 0.14],
        ecart: [0.34, 0.37],
        charge: versLaPoulie([0, 2.3, 1.05]),
        coudes: [1, -0.6, 0.2],
        haussement: [5, -5],
      }),
      TIRER,
    ),
  }),
  pulloverPoulie: () => ({
    porte: 'mains',
    azimut: 66,
    ancre: POULIE_DU_PULLOVER,
    cles: repeter(ramenerBrasTendus, TIRER),
  }),
});
