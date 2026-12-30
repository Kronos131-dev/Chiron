import { Chaleurs } from '../../../../shared/statue';
import { Cle, Effort, Passage } from '../geste';
import { Jambe, Pose, Triplet, viseeDepuis } from '../pose';

export const EN_DEGRES = 180 / Math.PI;
export type Sagittal = [haut: number, devant: number];

const FEMUR = 0.4137;
const TIBIA = 0.4118;
const CHEVILLE_AU_DESSUS_DU_SOL = 0.0889;
const DEMI_BASSIN = 0.0937;
const HANCHE_SOUS_LE_BASSIN = 0.0044;
const DU_BASSIN_AUX_LOMBES: Sagittal = [0.1452, 0.0176];
const DES_LOMBES_AU_THORAX: Sagittal = [0.1844, -0.0245];
const PALIERS = 5;
const RECUL_DES_HANCHES = 34;
const DEMI_TOURS_DE_VIS = 40;

export const EPAULE: Sagittal = [0.1965, -0.0341];
export const BARRE_SUR_LES_TRAPEZES: Sagittal = [0.2428, -0.1431];
export const BARRE_SUR_LES_CLAVICULES: Sagittal = [0.2128, 0.1319];
export const MILIEU_DU_PIED = 0.045;
export const BRAS_TENDU = 0.5935;
export const RAYON_DES_DISQUES = 0.225;

const enRadians = (degres: number) => (degres * Math.PI) / 180;

const basculer = ([haut, devant]: Sagittal, degres: number): Sagittal => {
  const angle = enRadians(degres);
  return [
    haut * Math.cos(angle) - devant * Math.sin(angle),
    haut * Math.sin(angle) + devant * Math.cos(angle),
  ];
};

export const melanger = (a: number, b: number, part: number) => a + (b - a) * part;

export function selon(part: number, ...valeurs: number[]): number {
  const lieu = Math.max(0, Math.min(1, part)) * (valeurs.length - 1);
  const rang = Math.min(valeurs.length - 2, Math.floor(lieu));
  return melanger(valeurs[rang], valeurs[rang + 1], lieu - rang);
}

export function resoudre(manque: (degres: number) => number, bas: number, haut: number): number {
  let [debut, fin] = [bas, haut];
  for (let i = 0; i < DEMI_TOURS_DE_VIS; i++) {
    const milieu = (debut + fin) / 2;
    if (manque(milieu) > 0) debut = milieu;
    else fin = milieu;
  }
  return (debut + fin) / 2;
}

export function surLeThorax(
  pose: Pick<Pose, 'bassin' | 'penche' | 'dos'>,
  point: Sagittal,
): Sagittal {
  const { bassin, penche = 0, dos = 0 } = pose;
  const troncons: [Sagittal, number][] = [
    [DU_BASSIN_AUX_LOMBES, penche],
    [DES_LOMBES_AU_THORAX, penche + dos / 2],
    [point, penche + dos],
  ];
  return troncons.reduce<Sagittal>(
    ([haut, devant], [os, angle]) => {
      const [dy, dz] = basculer(os, angle);
      return [haut + dy, devant + dz];
    },
    [bassin[1], bassin[2]],
  );
}

export interface Flexion {
  tibia: number;
  cuisse: number;
  ecart?: number;
  ouverture?: number;
  z?: number;
  hauteur?: number;
  talon?: number;
  resserre?: number;
}

// WHY: jambe presque droite, le genou n'est plus qu'à quelques millimètres de la ligne hanche-cheville, et
// l'écart des pieds suffit à le faire pointer de côté. Une rotule regarde la pointe du pied : c'est elle
// qui donne la direction tant que la flexion n'est pas franche.
const FLEXION_FRANCHE = 28;
const viserAvecLePied = (visee: Triplet, ouverture: number, flexion: number): Triplet => {
  const franche = Math.min(1, Math.abs(flexion) / FLEXION_FRANCHE);
  const longueur = Math.hypot(...visee) || 1;
  const pied: Triplet = [Math.sin(ouverture), 0, Math.cos(ouverture)];
  return pied.map(
    (axe, rang) => axe * (1 - franche) + (visee[rang] / longueur) * franche,
  ) as Triplet;
};

export function surLesPieds({
  tibia,
  cuisse,
  ecart = 0.13,
  ouverture = 10,
  z = 0,
  hauteur = 0,
  talon,
  resserre = 0,
}: Flexion): { bassin: Triplet; jambe: Jambe } {
  const [versLAvant, versLeDehors] = [enRadians(tibia), enRadians(ouverture)];
  const versLeMilieu = enRadians(resserre);
  const genou = {
    x: ecart + TIBIA * (Math.sin(versLAvant) * Math.sin(versLeDehors) - Math.sin(versLeMilieu)),
    y: hauteur + CHEVILLE_AU_DESSUS_DU_SOL + TIBIA * Math.cos(versLAvant) * Math.cos(versLeMilieu),
    z: z + TIBIA * Math.sin(versLAvant) * Math.cos(versLeDehors),
  };
  const montee = FEMUR * Math.cos(enRadians(cuisse));
  const lateral = genou.x - DEMI_BASSIN;
  const recul =
    Math.sqrt(Math.max(0, FEMUR ** 2 - montee ** 2 - lateral ** 2)) * Math.sign(cuisse || 1);
  const hanche = { y: genou.y + montee, z: genou.z - recul };
  const versLeGenou: Triplet = [
    genou.x - (DEMI_BASSIN + ecart) / 2,
    genou.y - (hanche.y + hauteur + CHEVILLE_AU_DESSUS_DU_SOL) / 2,
    genou.z - (hanche.z + z) / 2,
  ];
  const ligne: Triplet = [
    ecart - DEMI_BASSIN,
    hauteur + CHEVILLE_AU_DESSUS_DU_SOL - hanche.y,
    z - hanche.z,
  ];
  return {
    bassin: [0, hanche.y + HANCHE_SOUS_LE_BASSIN, hanche.z],
    jambe: {
      pied: [ecart, hauteur, z],
      ouverture,
      genou: viserAvecLePied(viseeDepuis(versLeGenou, ligne), versLeDehors, tibia + cuisse),
      ...(talon !== undefined && { talon }),
    },
  };
}

export function leGenou({ bassin, jambe }: Pick<Pose, 'bassin' | 'jambe'>): Triplet {
  const { pied = [0, 0, 0], genou = [0, 0, 1] } = jambe;
  const cheville: Triplet = [pied[0], pied[1] + CHEVILLE_AU_DESSUS_DU_SOL, pied[2]];
  const hanche: Triplet = [DEMI_BASSIN, bassin[1] - HANCHE_SOUS_LE_BASSIN, bassin[2]];
  const axe = hanche.map((valeur, rang) => valeur - cheville[rang]);
  const corde = Math.hypot(...axe);
  const ecart = genou.reduce((somme, valeur, rang) => somme + (valeur * axe[rang]) / corde ** 2, 0);
  const versLAvant = genou.map((valeur, rang) => valeur - ecart * axe[rang]);
  const avancee =
    Math.sqrt(Math.max(0, FEMUR * TIBIA - corde ** 2 / 4)) / (Math.hypot(...versLAvant) || 1);
  return axe.map(
    (valeur, rang) => cheville[rang] + valeur / 2 + versLAvant[rang] * avancee,
  ) as Triplet;
}

// WHY: vue de face, la jambe qui pousse est droite : genou au-dessus de la cheville, cheville dans
// l'axe du pied. Le bassin est donné, l'écart et le recul du talon aussi ; le reste s'en déduit.
export function jambesParalleles(bassin: Triplet, ecart: number, tibia: number): Jambe {
  const hanche = { x: DEMI_BASSIN, y: bassin[1], z: bassin[2] };
  const genouY = CHEVILLE_AU_DESSUS_DU_SOL + TIBIA * Math.cos(enRadians(tibia));
  const reste = FEMUR ** 2 - (ecart - hanche.x) ** 2 - (genouY - hanche.y) ** 2;
  const genouZ = hanche.z + Math.sqrt(Math.max(0, reste));
  const chevilleZ = genouZ - TIBIA * Math.sin(enRadians(tibia));
  return {
    pied: [ecart, 0, chevilleZ],
    ouverture: 6,
    genou: viseeDepuis(
      [
        ecart - (hanche.x + ecart) / 2,
        genouY - (hanche.y + CHEVILLE_AU_DESSUS_DU_SOL) / 2,
        genouZ - (hanche.z + chevilleZ) / 2,
      ],
      [ecart - hanche.x, CHEVILLE_AU_DESSUS_DU_SOL - hanche.y, chevilleZ - hanche.z],
    ),
  };
}

export interface Charniere {
  tibia?: number;
  ecart?: number;
  ouverture?: number;
  hauteur?: number;
  recul?: number;
  resserre?: number;
  genou?: Genou;
}

type Genou = [debout: number, penche: number];
// WHY: mesuré chez des pratiquants, le genou plie de 5° au good morning et de 15 à 33° au soulevé
// roumain ; au soulevé jambes tendues il reste déverrouillé et ne bouge plus. Ce sont les hanches qui
// reculent, pas les genoux qui plient. Sources : 10.1186/2052-1847-5-27, 10.1016/j.jesf.2018.08.001.
export const GENOU_DU_ROUMAIN: Genou = [10, 20];
export const GENOU_DEVERROUILLE: Genou = [10, 15];
export const GENOU_DU_GOOD_MORNING: Genou = [9, 12];

const RECUL_JAMBES_RAIDES = 21;
const jambesRaides = (penche: number, [debout, penches]: Genou, ecartees: number) => {
  const bascule = Math.sin(enRadians(Math.max(0, penche)));
  const genou = melanger(debout, penches, bascule);
  const cuisse = melanger(debout / 2, RECUL_JAMBES_RAIDES, bascule);
  const deLaVerticale = Math.cos(enRadians(cuisse)) * Math.cos(enRadians(ecartees));
  return { tibia: genou - cuisse, cuisse: Math.acos(deLaVerticale) * EN_DEGRES };
};

// WHY: le buste pèse les deux tiers du corps. S'il se penche sans que les hanches reculent, le poids
// passe devant les orteils ; le recul est donc fonction de l'inclinaison, pas une donnée à part.
export function enCharniere(
  penche: number,
  {
    tibia = 3,
    ecart = 0.12,
    ouverture = 8,
    hauteur = 0,
    recul = 0,
    resserre = 0,
    genou,
  }: Charniere = {},
): Omit<Pose, 'bras'> {
  const jambes = genou
    ? jambesRaides(penche, genou, resserre)
    : {
        tibia,
        cuisse: RECUL_DES_HANCHES * Math.sin(enRadians(Math.max(0, penche))) + tibia * 1.1 + recul,
      };
  const { bassin, jambe } = surLesPieds({
    ...jambes,
    ecart,
    ouverture,
    hauteur,
    resserre,
    z: -0.02,
  });
  const [monte, avance] = basculer([HANCHE_SOUS_LE_BASSIN, 0], penche);
  return {
    bassin: genou
      ? [bassin[0], bassin[1] - HANCHE_SOUS_LE_BASSIN + monte, bassin[2] + avance]
      : bassin,
    jambe,
    penche,
    tete: -penche * 0.3,
  };
}

// WHY: une charge libre ne tient l'équilibre qu'à l'aplomb du milieu du pied. L'inclinaison du buste
// n'est donc pas choisie : elle se déduit des jambes et de l'endroit où la charge repose.
export function equilibrer(pose: Pose, charge: Sagittal, aplomb = MILIEU_DU_PIED): Pose {
  const penche = resoudre(
    (degres) => aplomb - surLeThorax({ ...pose, penche: degres }, charge)[1],
    -30,
    100,
  );
  return { ...pose, penche };
}

export function saisir(pose: Pose, [haut, devant]: Sagittal, portee = BRAS_TENDU): Pose {
  const penche = resoudre(
    (degres) => {
      const [y, z] = surLeThorax({ ...pose, penche: degres }, EPAULE);
      return Math.hypot(y - haut, z - devant) - portee;
    },
    -10,
    100,
  );
  return { ...pose, penche };
}

export function sousLesBras(pose: Pose, devant: number, portee = BRAS_TENDU): number {
  const [y, z] = surLeThorax(pose, EPAULE);
  return y - Math.sqrt(Math.max(0, portee ** 2 - (z - devant) ** 2));
}

export const jalonner = (chemin: (part: number) => Pose, paliers = PALIERS): Passage[] =>
  Array.from({ length: paliers }, (_, rang) => {
    const part = (rang + 1) / (paliers + 1);
    return { part, pose: chemin(part) };
  });

export interface Repetition {
  aller?: number;
  retour?: number;
  enHaut?: number;
  enBas?: number;
  effortAller?: Effort;
  effortRetour?: Effort;
  renfortAller?: Chaleurs;
  renfortRetour?: Chaleurs;
  parLeRetour?: (part: number) => Pose;
  paliers?: number;
}

// WHY: chaque articulation a son propre moment. Échantillonner la trajectoire entre les deux bouts
// garde la barre au-dessus du pied, là où deux poses extrêmes fondues l'une dans l'autre la
// laisseraient partir en ligne droite.
export function repeter(
  chemin: (part: number) => Pose,
  {
    aller = 1.2,
    retour = 1.7,
    enHaut = 0.3,
    enBas = 0.3,
    effortAller,
    effortRetour,
    renfortAller,
    renfortRetour,
    parLeRetour = chemin,
    paliers = PALIERS,
  }: Repetition = {},
): Cle[] {
  return [
    {
      pose: chemin(0),
      duree: retour,
      pause: enBas,
      par: jalonner((part) => parLeRetour(1 - part), paliers),
      ...(effortRetour && { effort: effortRetour }),
      ...(renfortRetour && { renfort: renfortRetour }),
    },
    {
      pose: chemin(1),
      duree: aller,
      pause: enHaut,
      par: jalonner(chemin, paliers),
      ...(effortAller && { effort: effortAller }),
      ...(renfortAller && { renfort: renfortAller }),
    },
  ];
}
