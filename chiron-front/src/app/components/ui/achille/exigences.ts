import { MathUtils, Quaternion, Vector3 } from 'three';
import { approcher, avancerLaMain, deplacer, viser } from './contact';
import { Contour, contourDeLaCuisse, Contours, poserContre, RAYON_DE_LA_BARRE } from './contours';
import { brasDe, mesurer } from './envergure';
import type { Contact, Geste } from './geste';
import type { CorpsPose, Cote, Pose, Squelette, Triplet } from './pose';

const COTES: Cote[] = ['G', 'D'];
const DROITE = new Vector3(1, 0, 0);
const AVANT = new Vector3(0, 0, 1);
const NEGLIGEABLE = 0.003;
const REPRISES = 4;
const FRANCHEMENT_DEVANT = 0.35;
const RAYON_DU_GENOU = 0.056;
const LE_PLUS_LOIN_DES_JAMBES = 0.14;
const BRAS_SOUS_L_EPAULE = 0.25;
const HAUT_DU_VENTRE = 0.06;
const BRAS_VERROUILLE = 0.997;
const PRESQUE_VERROUILLE = 0.0008;
const GENOU_AU_SOL = 0.15;
const QUITTER_LES_CUISSES = 0.25;

export interface Etat {
  pose: Pose;
  posee: CorpsPose;
}

const milieuDesMains = ({ mains }: CorpsPose) =>
  mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);

// WHY: à genoux, le corps pivote sur ses genoux ; pieds dans les sangles ou sur un ballon, il pivote sur
// ses chevilles. Genoux ramenés sous le buste, les prendre pour appui le ferait basculer la tête en bas.
const appuiDesJambes = ({ os, chevilles }: CorpsPose): Vector3 => {
  const genou = os.get('jambeG')!.position;
  return genou.y < GENOU_AU_SOL ? genou : chevilles.G;
};

export function pivoterSurLAppui({ pose, posee }: Etat, descente: number): Pose {
  const { jambe, jambeDroite, bassin, penche = 0 } = pose;
  const { y, z } = appuiDesJambes(posee);
  const [appuiY, appuiZ] = jambe.pied ? jambe.pied.slice(1) : [y, z];
  const angle = descente / (posee.os.get('thorax')!.position.z - appuiZ);
  const [cosinus, sinus] = [Math.cos(angle), Math.sin(angle)];
  const tourner = ([x, haut, devant]: Triplet): Triplet => [
    x,
    haut * cosinus - devant * sinus,
    haut * sinus + devant * cosinus,
  ];
  const [large, haut, devant] = tourner([bassin[0], bassin[1] - appuiY, bassin[2] - appuiZ]);
  const suivre = (membre: typeof jambe) =>
    membre.cuisse ? { ...membre, cuisse: tourner(membre.cuisse) } : membre;
  return {
    ...pose,
    bassin: [large, haut + appuiY, devant + appuiZ],
    penche: penche + MathUtils.radToDeg(angle),
    jambe: suivre(jambe),
    ...(jambeDroite && { jambeDroite: suivre(jambeDroite) }),
  };
}

export function hausser({ pose }: Etat, { x, y, z }: Vector3): Pose {
  const [large, haut, devant] = pose.bassin;
  return { ...pose, bassin: [large + x, haut + y, devant + z] };
}

function progression(valeurs: number[], extreme: number, oppose: number): number[] {
  if (Math.abs(extreme - oppose) < NEGLIGEABLE) return valeurs.map(() => 1);
  return valeurs.map((valeur) =>
    MathUtils.smoothstep((valeur - oppose) / (extreme - oppose), 0, 1),
  );
}

function passerLeMenton(
  etats: Etat[],
  [haut, devant]: Contours['menton'],
  marge: number,
  squelette: Squelette,
) {
  const depassements = etats.map(({ posee }) => {
    const { position, rotation } = posee.os.get('tete')!;
    const menton = new Vector3(0, haut, devant).sub(squelette.pivot('tete'));
    return menton.applyQuaternion(rotation).add(position).y - milieuDesMains(posee).y;
  });
  const sommet = Math.max(...depassements);
  const manque = marge - sommet;
  if (manque < NEGLIGEABLE) return etats.map(({ pose }) => pose);
  const parts = progression(depassements, sommet, Math.min(...depassements));
  return etats.map((etat, rang) => hausser(etat, new Vector3(0, manque * parts[rang], 0)));
}

function hauteurDeLaPoitrine(posee: CorpsPose, contours: Contours, squelette: Squelette) {
  if (squelette.aUnePeau) {
    let plusBas = Infinity;
    squelette.parcourirLaPeau(posee, 'poitrine', ({ y }) => (plusBas = Math.min(plusBas, y)));
    return plusBas;
  }
  const { bas, pas, z } = contours.poitrine;
  const sousLesPectoraux = contours.jalons.basDesPectoraux - HAUT_DU_VENTRE;
  const { position, rotation } = posee.os.get('thorax')!;
  const pivot = squelette.pivot('thorax');
  const points = z.map((avancee, rang) => new Vector3(0, bas + rang * pas, avancee));
  const hauteurs = points
    .filter(({ y }) => y > sousLesPectoraux)
    .map((point) => point.sub(pivot).applyQuaternion(rotation).add(position).y);
  return Math.min(...hauteurs);
}

function descendreLaPoitrine(
  etats: Etat[],
  contours: Contours,
  garde: number,
  squelette: Squelette,
) {
  const hauteurs = etats.map(({ posee }) => hauteurDeLaPoitrine(posee, contours, squelette));
  const plusBas = Math.min(...hauteurs);
  if (Math.abs(plusBas - garde) < NEGLIGEABLE) return etats.map(({ pose }) => pose);
  const parts = progression(hauteurs, plusBas, Math.max(...hauteurs));
  return etats.map((etat, rang) => pivoterSurLAppui(etat, (plusBas - garde) * parts[rang]));
}

function hauteurDuCrane({ os }: CorpsPose, { enveloppe }: Contours, squelette: Squelette): number {
  const { position, rotation } = os.get('tete')!;
  const crane = enveloppe['tete'].map((lieu) =>
    new Vector3(...lieu).sub(squelette.pivot('tete')).applyQuaternion(rotation).add(position),
  );
  return Math.min(...crane.map(({ y }) => y));
}

function descendreLaTete(
  poses: Pose[],
  contours: Contours,
  garde: number,
  squelette: Squelette,
): Pose[] {
  let descendues = poses;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const etats = descendues.map((pose) => ({ pose, posee: squelette.poser(pose) }));
    const hauteurs = etats.map(({ posee }) => hauteurDuCrane(posee, contours, squelette));
    const [bas, haut] = [Math.min(...hauteurs), Math.max(...hauteurs)];
    const enHaut = etats[hauteurs.indexOf(haut)];
    const manque = Math.min(...COTES.map((cote) => flechissement(enHaut, cote, squelette)));
    const parts = progression(hauteurs, bas, haut);
    descendues = etats.map((etat, rang) => {
      const montee = MathUtils.lerp(manque, garde - bas, parts[rang]);
      return etat.pose.jambe.pied
        ? pivoterSurLAppui(etat, -montee)
        : hausser(etat, new Vector3(0, montee, 0));
    });
  }
  return descendues;
}

function garderLaPoitrineDevantLesMains(
  etats: Etat[],
  contour: Contour,
  garde: number,
  squelette: Squelette,
) {
  const ecarts = etats.map(({ posee }) => {
    const { position, rotation } = posee.os.get('thorax')!;
    const mains = milieuDesMains(posee)
      .sub(position)
      .applyQuaternion(rotation.clone().invert())
      .add(squelette.pivot('thorax'));
    return mains.z - poserContre(contour, mains.y, 1);
  });
  const plusPres = Math.min(...ecarts);
  if (Math.abs(plusPres - garde) < NEGLIGEABLE) return etats.map(({ pose }) => pose);
  const parts = progression(ecarts, plusPres, Math.max(...ecarts));
  return etats.map((etat, rang) => {
    const { y, z } = etat.posee.os.get('thorax')!.position;
    const [, appuiY, appuiZ] = etat.pose.jambe.pied ?? etat.pose.bassin;
    const auSol = (z - appuiZ) / Math.hypot(y - appuiY, z - appuiZ);
    return pivoterSurLAppui(etat, (plusPres - garde) * parts[rang] * auSol);
  });
}

function menerLeCorpsALaBarre(
  etats: Etat[],
  contours: Contours,
  endroit: Contact,
  squelette: Squelette,
): Pose[] {
  const { modele: _, ...relief } = contours;
  const ecarts = COTES.map((cote) => {
    const approches = etats.map(({ posee }) =>
      approcher(squelette, relief, posee, cote, endroit === 'nuque'),
    );
    const cible = viser(endroit, relief, approches);
    return approches.map((approche) => deplacer(relief, approche, cible));
  });
  return etats.map((etat, rang) => {
    const { rotation } = etat.posee.os.get('thorax')!;
    const [gauche, droite] = ecarts.map((ecart) => ecart[rang]);
    const corps = gauche.clone().add(droite).multiplyScalar(-0.5).applyQuaternion(rotation);
    return etat.pose.jambe.pied ? pivoterSurLAppui(etat, -corps.y) : hausser(etat, corps);
  });
}

function ecartAuMembre(
  barre: Vector3,
  haut: Vector3,
  bas: Vector3,
  longueur: number,
  contour: Contour,
  deFace: number,
) {
  const axe = bas.clone().sub(haut).setX(0);
  const projetee = axe.length();
  axe.normalize();
  const dehors = DROITE.clone().cross(axe).negate();
  const lieu = barre.clone().sub(haut).setX(0);
  if (dehors.z < FRANCHEMENT_DEVANT) return Infinity;
  const contre = MathUtils.lerp(
    RAYON_DE_LA_BARRE,
    poserContre(contour, (lieu.dot(axe) / projetee) * longueur, 1),
    deFace,
  );
  return (lieu.dot(dehors) - contre) / dehors.z;
}

function ecartAuGenou(barre: Vector3, genou: Vector3, deFace: number): number {
  const portee = RAYON_DU_GENOU * deFace + RAYON_DE_LA_BARRE;
  const hauteur = barre.y - genou.y;
  if (Math.abs(hauteur) >= portee) return Infinity;
  return barre.z - genou.z - Math.sqrt(portee ** 2 - hauteur ** 2);
}

// WHY: le contour se relève sur une jambe qui regarde devant. Pointe et genou ouverts, c'est le côté de la
// cuisse, moins épais, que la barre longe.
function tourneeVersLAvant({ os }: CorpsPose, membre: string): number {
  const { x } = AVANT.clone().applyQuaternion(os.get(membre)!.rotation);
  return Math.sqrt(1 - x * x);
}

export function flexionDeLaHanche({ os }: CorpsPose, cote: Cote): number {
  const versLeBas = new Vector3(0, -1, 0).applyQuaternion(os.get('bassin')!.rotation).setX(0);
  const cuisse = os
    .get(`jambe${cote}`)!
    .position.clone()
    .sub(os.get(`cuisseHaut${cote}`)!.position);
  return MathUtils.radToDeg(versLeBas.angleTo(cuisse.setX(0)));
}

function reculerVersLesJambes(
  { posee }: Etat,
  contours: Contours,
  squelette: Squelette,
  auPlusBas: number,
): Vector3 {
  const barre = milieuDesMains(posee);
  const depart = barre.clone();
  const { position: epaule } = posee.os.get('brasHautG')!;
  const bras = Math.hypot(depart.y - epaule.y, depart.z - epaule.z);
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const ecarts = COTES.flatMap((cote) => {
      const [hanche, genou, cheville] = ['cuisseHaut', 'jambe', 'pied'].map(
        (os) => posee.os.get(`${os}${cote}`)!.position,
      );
      const [cuisse, jambe] = ['cuisseBas', 'jambe'].map((os) =>
        tourneeVersLAvant(posee, `${os}${cote}`),
      );
      const longueur = (de: string, a: string) =>
        squelette.pivot(`${de}${cote}`).distanceTo(squelette.pivot(`${a}${cote}`));
      return [
        ecartAuMembre(
          barre,
          hanche,
          genou,
          longueur('cuisseHaut', 'jambe'),
          contourDeLaCuisse(contours, flexionDeLaHanche(posee, cote)),
          cuisse,
        ),
        ecartAuMembre(barre, genou, cheville, longueur('jambe', 'pied'), contours.tibia, jambe),
        ecartAuGenou(barre, genou, jambe),
      ];
    });
    const { position, rotation } = posee.os.get('bassin')!;
    const auBassin = barre
      .clone()
      .sub(position)
      .applyQuaternion(rotation.clone().invert())
      .add(squelette.pivot('bassin'));
    ecarts.push(auBassin.z - poserContre(contours.hanches, auBassin.y, 1));
    const ecart = Math.min(...ecarts.filter((e) => Math.abs(e) < LE_PLUS_LOIN_DES_JAMBES));
    if (!Number.isFinite(ecart)) break;
    barre.z -= ecart;
    const tendu = epaule.y - Math.sqrt(Math.max(0, bras ** 2 - (barre.z - epaule.z) ** 2));
    barre.y = Math.max(auPlusBas, tendu);
  }
  return barre.sub(depart);
}

const sousLesGenoux = ({ os }: CorpsPose, barre: number): number =>
  1 - MathUtils.smoothstep(barre - os.get('jambeG')!.position.y, 0, QUITTER_LES_CUISSES);

function longerLesJambes(
  etats: Etat[],
  contours: Contours,
  squelette: Squelette,
  jusquAuxGenoux: boolean,
): Pose[] {
  const auPlusBas = Math.min(...etats.map(({ posee }) => milieuDesMains(posee).y));
  return etats.map((etat) => {
    const { pose, posee } = etat;
    const recul = reculerVersLesJambes(etat, contours, squelette, auPlusBas);
    if (jusquAuxGenoux) {
      recul.multiplyScalar(1 - sousLesGenoux(posee, milieuDesMains(posee).y));
    }
    const versLeBuste: Quaternion = posee.os.get('thorax')!.rotation.clone().invert();
    recul.applyQuaternion(versLeBuste);
    const suivre = (cote: Cote) =>
      avancerLaMain(
        squelette,
        posee,
        cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras,
        cote,
        recul,
      );
    return { ...pose, bras: suivre('G'), ...(pose.brasDroit && { brasDroit: suivre('D') }) };
  });
}

// WHY: une pompe ne compte que bras tendus en haut. Le corps remonte donc autour de ses pieds jusqu'au
// verrouillage, et d'autant moins que la poitrine approche de ses mains.
function verrouillerEnHaut(poses: Pose[], squelette: Squelette): Pose[] {
  let verrouillees = poses;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const etats = verrouillees.map((pose) => ({ pose, posee: squelette.poser(pose) }));
    const hauteurs = etats.map(({ posee }) => posee.os.get('thorax')!.position.y);
    const sommet = hauteurs.indexOf(Math.max(...hauteurs));
    const manque = Math.min(...COTES.map((cote) => flechissement(etats[sommet], cote, squelette)));
    if (!Number.isFinite(manque) || manque < PRESQUE_VERROUILLE) return verrouillees;
    const parts = progression(hauteurs, hauteurs[sommet], Math.min(...hauteurs));
    verrouillees = etats.map((etat, rang) => pivoterSurLAppui(etat, -manque * parts[rang]));
  }
  return verrouillees;
}

function flechissement({ pose, posee }: Etat, cote: Cote, squelette: Squelette): number {
  const portee = mesurer(squelette, posee, brasDe(pose, cote), cote);
  if (!portee || portee.epaule.y - portee.but.y < BRAS_SOUS_L_EPAULE) return Infinity;
  return portee.permise * BRAS_VERROUILLE - portee.distance;
}

export function satisfaireLExigence(
  poses: Pose[],
  { exigence }: Geste,
  squelette: Squelette,
): Pose[] {
  const { contours } = squelette;
  if (!contours || !exigence) return poses;
  const etats = poses.map((pose) => ({ pose, posee: squelette.poser(pose) }));
  switch (exigence.type) {
    case 'mentonAuDessus':
      return passerLeMenton(etats, contours.menton, exigence.marge, squelette);
    case 'poitrineAuSol':
      return verrouillerEnHaut(
        descendreLaPoitrine(etats, contours, exigence.garde, squelette),
        squelette,
      );
    case 'teteAuSol':
      return descendreLaTete(poses, contours, exigence.garde, squelette);
    case 'poitrineAuxMains':
      return verrouillerEnHaut(
        garderLaPoitrineDevantLesMains(etats, contours.poitrine, exigence.garde, squelette),
        squelette,
      );
    case 'corpsALaBarre':
      return menerLeCorpsALaBarre(etats, contours, exigence.endroit, squelette);
    case 'barreAuxJambes':
      return longerLesJambes(etats, contours, squelette, !!exigence.jusquAuxGenoux);
  }
}
