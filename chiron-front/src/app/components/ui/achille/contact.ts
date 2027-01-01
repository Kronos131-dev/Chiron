import { MathUtils, Quaternion, Vector3 } from 'three';
import {
  Contours,
  dehorsDe,
  estUnAppui,
  Jalon,
  Buste,
  FaceDuBuste,
  poserContre,
  RAYON_DE_LA_BARRE,
} from './contours';
import type { Contact, Geste } from './geste';
import type { Bras, CorpsPose, Cote, Pose, Squelette, Triplet } from './pose';

const COTES: Cote[] = ['G', 'D'];
const PORTES_AU_PIED_OU_AU_COUDE = new Set(['cheville', 'chevilles', 'coudes']);
const LOIN_DU_CORPS = 0.26;
const HORS_DU_BUSTE = 0.05;
const NEGLIGEABLE = 0.002;
const A_L_APLOMB = 0.012;
const AU_DESSUS_DU_COU_POUR_LA_NUQUE = 0.004;

interface Approche {
  hauteur: number;
  devant: number;
  contour: FaceDuBuste;
  distance: number;
}

interface Cible {
  hauteur: number;
  distance: number;
  visee: number | null;
}

const brasDe = ({ bras, brasDroit }: Pose, cote: Cote): Bras =>
  cote === 'D' ? (brasDroit ?? bras) : bras;
export const tientUneCharge = ({ porte }: Geste) =>
  !!porte && !estUnAppui(porte) && !PORTES_AU_PIED_OU_AU_COUDE.has(porte);
export const serreUnePrise = ({ paume, tendue, avecLaTete, fixe }: Bras) =>
  !paume && !tendue && !avecLaTete && !fixe;

// WHY: un bras écrit par ses angles dit comment les articulations tournent : une élévation garde son coude
// déverrouillé, un curl garde son coude au corps. Viser une distance à la poitrine les plierait autrement.
const estEcritEnAngles = ({ bras, main }: Bras) => !!bras && !main;

function distanceAuRelief(relief: Buste, contour: FaceDuBuste, hauteur: number, devant: number) {
  const dehors = dehorsDe(contour);
  return (devant - poserContre(relief[contour], hauteur, dehors)) * dehors;
}

function presenceAuBuste({ bas, pas, z }: Buste['poitrine'], hauteur: number): number {
  const haut = bas + pas * (z.length - 1);
  const marge = Math.min(hauteur - bas, haut - hauteur);
  return MathUtils.smoothstep(marge, 0, HORS_DU_BUSTE);
}

const proximite = (distance: number) => 1 - MathUtils.smoothstep(distance, 0, LOIN_DU_CORPS);

const transposer = (hauteur: number, { jalons }: Buste, vers: Buste): number => {
  const noms = Object.keys(jalons) as Jalon[];
  const suivant = noms.findIndex((nom) => jalons[nom] > hauteur);
  if (suivant <= 0) {
    const bord = noms[suivant === 0 ? 0 : noms.length - 1];
    return hauteur + vers.jalons[bord] - jalons[bord];
  }
  const [avant, apres] = [noms[suivant - 1], noms[suivant]];
  return MathUtils.mapLinear(
    hauteur,
    jalons[avant],
    jalons[apres],
    vers.jalons[avant],
    vers.jalons[apres],
  );
};

export function approcher(
  squelette: Squelette,
  relief: Buste,
  posee: CorpsPose,
  cote: Cote,
  parLaNuque: boolean,
): Approche {
  const { position, rotation } = posee.os.get('thorax')!;
  const { y: hauteur, z: devant } = posee.mains[cote].prise
    .clone()
    .sub(position)
    .applyQuaternion(rotation.clone().invert())
    .add(squelette.pivot('thorax'));
  const derriere = parLaNuque ? 'nuque' : 'dos';
  const contour = devant < 0 ? derriere : 'poitrine';
  return {
    hauteur,
    devant,
    contour,
    distance: distanceAuRelief(relief, contour, hauteur, devant),
  };
}

// WHY: près du buste, une main garde sa distance au corps ; loin de lui, c'est l'angle du bras qui compte.
export function attacheAuBuste(
  squelette: Squelette,
  contours: Buste,
  posee: CorpsPose,
  cote: Cote,
): number {
  const { hauteur, contour, distance } = approcher(squelette, contours, posee, cote, false);
  return presenceAuBuste(contours[contour], hauteur) * proximite(Math.max(0, distance));
}

export function viser(
  contact: Contact | undefined,
  contours: Buste,
  approches: Approche[],
): Cible | null {
  if (!contact) return null;
  const contour = contact === 'nuque' ? 'nuque' : 'poitrine';
  const proches = approches.filter(
    (approche) =>
      approche.contour === contour && presenceAuBuste(contours[contour], approche.hauteur) > 0,
  );
  if (!proches.length) return null;
  const { hauteur, distance } = proches.reduce((a, b) => (b.distance < a.distance ? b : a));
  const visee =
    contact === 'nuque'
      ? contours.jalons.cou + AU_DESSUS_DU_COU_POUR_LA_NUQUE
      : contours.jalons[contact];
  return { hauteur, distance, visee };
}

export function deplacer(contours: Contours, approche: Approche, cible: Cible | null): Vector3 {
  const { hauteur, devant, contour, distance } = approche;
  const origine = contours.modele ?? contours;
  const presence = presenceAuBuste(origine[contour], hauteur);
  const rappel = cible ? cible.distance / proximite(cible.distance) : 0;
  const voulue = distance - rappel * proximite(distance);
  const part = proximite(Math.max(0, voulue)) * presence;
  if (!part) return new Vector3();
  const hauteurVoulue = cible?.visee
    ? hauteur + cible.visee - cible.hauteur
    : transposer(hauteur, origine, contours);
  const dy = (hauteurVoulue - hauteur) * part;
  const contre = poserContre(contours[contour], hauteur + dy, dehorsDe(contour));
  return new Vector3(0, dy, (contre + voulue * dehorsDe(contour) - devant) * part);
}

// WHY: guidée par des rails, une barre monte à l'aplomb. Ne corriger que le bas la ferait avancer en
// chemin : le recul trouvé au contact vaut donc pour toute la course.
function garderLAplomb(
  posees: CorpsPose[],
  approches: Approche[],
  deplacements: Vector3[],
  cote: Cote,
): Vector3[] {
  const devants = posees.map(({ mains }) => mains[cote].prise.z);
  if (Math.max(...devants) - Math.min(...devants) > A_L_APLOMB) return deplacements;
  const rotations = posees.map(({ os }) => os.get('thorax')!.rotation);
  const dansLeMonde = deplacements.map((ecart, rang) =>
    ecart.clone().applyQuaternion(rotations[rang]),
  );
  const auPlusPres = approches.reduce((a, b) => (b.distance < a.distance ? b : a));
  const { z: recul } = dansLeMonde[approches.indexOf(auPlusPres)];
  return dansLeMonde.map((ecart, rang) =>
    ecart.setZ(recul).applyQuaternion(rotations[rang].clone().invert()),
  );
}

export function avancerLaMain(
  squelette: Squelette,
  posee: CorpsPose,
  ecrit: Bras,
  cote: Cote,
  deplacement: Vector3,
): Bras {
  const bras = ecrit.main ? ecrit : squelette.brasVuDuBuste(posee, ecrit, cote);
  const versLeMonde = bras.avecLeBuste ? new Quaternion() : posee.os.get('thorax')!.rotation;
  const { x, y, z } = deplacement.clone().applyQuaternion(versLeMonde);
  const [large, haut, devant] = bras.main!;
  const signe = cote === 'G' ? 1 : -1;
  return { ...bras, main: [large + x * signe, haut + y, devant + z] as Triplet };
}

// WHY: tous les gestes sont écrits contre le buste d'Achille. Sur une poitrine moins profonde, la même
// barre s'arrête cinq centimètres trop tôt : la répétition ne vaut rien. Chaque main garde donc sa
// distance au corps qui la porte, et un geste qui exige un contact l'obtient sur les deux statues.
export function mettreAuContact(poses: Pose[], geste: Geste, squelette: Squelette): Pose[] {
  const { contours } = squelette;
  if (!contours || !tientUneCharge(geste) || (!contours.modele && !geste.contact)) return poses;
  const posees = poses.map((pose) => squelette.poser(pose));
  const corriger = (cote: Cote): Bras[] => {
    const bras = poses.map((pose) => brasDe(pose, cote));
    if (!bras.every(serreUnePrise) || bras.some(estEcritEnAngles)) return bras;
    const approches = posees.map((posee) =>
      approcher(squelette, contours.modele ?? contours, posee, cote, geste.contact === 'nuque'),
    );
    const cible = viser(geste.contact, contours, approches);
    const deplacements = garderLAplomb(
      posees,
      approches,
      approches.map((approche) => deplacer(contours, approche, cible)),
      cote,
    );
    if (Math.max(...deplacements.map((ecart) => ecart.length())) < NEGLIGEABLE) return bras;
    return bras.map((ecrit, rang) =>
      avancerLaMain(squelette, posees[rang], ecrit, cote, deplacements[rang]),
    );
  };
  const [gauches, droites] = COTES.map(corriger);
  return poses.map((pose, rang) => ({
    ...pose,
    bras: gauches[rang],
    ...(pose.brasDroit && { brasDroit: droites[rang] }),
  }));
}

const SUR_LES_PECTORAUX = new Set<Contact | undefined>([
  'basDesPectoraux',
  'milieuDesPectoraux',
  'hautDesPectoraux',
]);
const LARGEUR_DE_LA_POITRINE = 0.2;
const DANS_LA_PEAU = 0.003;
const SE_POSE_ENCORE = 0.004;
const REPRISES_SUR_LA_PEAU = 3;

const milieuDesPrises = ({ mains }: CorpsPose) =>
  mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);

function jusquALaPoitrine(squelette: Squelette, posee: CorpsPose): Vector3 {
  const barre = milieuDesPrises(posee);
  let proche = new Vector3(0, 0, Infinity);
  squelette.parcourirLaPeau(posee, 'poitrine', (lieu) => {
    if (Math.abs(lieu.x) > LARGEUR_DE_LA_POITRINE) return;
    const ecart = new Vector3(0, lieu.y - barre.y, lieu.z - barre.z);
    if (ecart.lengthSq() < proche.lengthSq()) proche = ecart;
  });
  return proche;
}

// WHY: le contour est celui du corps debout. Couché, omoplates serrées et bras sous la barre, la poitrine
// s'en éloigne de trois à cinq centimètres : la barre s'arrêtait avant elle. On finit donc sur la peau posée,
// et les autres moments suivent d'autant moins qu'ils sont loin du corps.
export function finirSurLaPeau(poses: Pose[], geste: Geste, squelette: Squelette): Pose[] {
  const droite = poses.every(({ bras, brasDroit }) => serreUnePrise(bras) && !brasDroit);
  if (!SUR_LES_PECTORAUX.has(geste.contact) || !squelette.aUnePeau || !droite) return poses;
  let finies = poses;
  for (let reprise = 0; reprise < REPRISES_SUR_LA_PEAU; reprise++) {
    const posees = finies.map((pose) => squelette.poser(pose));
    const ecarts = posees.map((posee) => jusquALaPoitrine(squelette, posee));
    const distances = ecarts.map((ecart) => ecart.length() - RAYON_DE_LA_BARRE + DANS_LA_PEAU);
    const auPlusPres = Math.min(...distances);
    if (Math.abs(auPlusPres) < SE_POSE_ENCORE) return finies;
    const vers = ecarts[distances.indexOf(auPlusPres)].clone().setLength(auPlusPres);
    finies = finies.map((pose, rang) => {
      const part = proximite(Math.max(0, distances[rang] - auPlusPres));
      const pas = vers.clone().multiplyScalar(part);
      if (auPlusPres < 0) pas.negate();
      const bras = pose.bras.main
        ? pose.bras
        : squelette.brasVuDuBuste(posees[rang], pose.bras, 'G');
      const [x, y, z] = bras.main!;
      return { ...pose, bras: { ...bras, main: [x, y + pas.y, z + pas.z] as Triplet } };
    });
  }
  return finies;
}
