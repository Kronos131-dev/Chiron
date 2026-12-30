import { MathUtils, Vector3 } from 'three';
import { APPUIS_DU_MODELE, estUnAppui } from './contours';
import type { Decor, Geste } from './geste';
import type { Bras, CorpsPose, Cote, Pose, Squelette, Triplet } from './pose';

const EPAULE_DU_MODELE = 0.2632;
const RETRAIT_NEGLIGEABLE = 0.01;
const PRISE = { etroite: 0.18, large: 0.42 };
const MAIN_PRES_DU_PIED = 0.2;
const REPRISES = 3;
const PRESQUE_TENDU = 0.998;
const DEBUT_DU_RACCOURCI = 0.7;
// WHY: bras verrouillé, l'omoplate donne encore quelques millimètres. S'arrêter pile à la longueur des os
// laisserait le coude plié d'une quinzaine de degrés : à cet endroit, un millimètre en vaut plusieurs.
export const TOUT_AU_BOUT = 1.005;
const AU_DESSUS_DE_L_EPAULE = 0.3;
const SUR_LA_BARRE = 0.12;
const D_UN_SEUL_BLOC = 0.02;
export const COTES: Cote[] = ['G', 'D'];
const DECORS_QUI_IMPOSENT_L_ECART = new Set(['tige', 'caisson', 'paralleles', 'volant', 'chariot']);

export interface Portee {
  epaule: Vector3;
  but: Vector3;
  distance: number;
  permise: number;
}

export const brasDe = ({ bras, brasDroit }: Pose, cote: Cote): Bras =>
  cote === 'D' ? (brasDroit ?? bras) : bras;
const signeDe = (cote: Cote) => (cote === 'G' ? 1 : -1);
const aUnPiedPose = ({ jambe, jambeDroite = jambe }: Pose) => !!jambe.pied || !!jambeDroite.pied;

export function remplacerLesBras(pose: Pose, refaire: (bras: Bras, cote: Cote) => Bras): Pose {
  return {
    ...pose,
    bras: refaire(pose.bras, 'G'),
    ...(pose.brasDroit && { brasDroit: refaire(pose.brasDroit, 'D') }),
  };
}

function ajusterLesPoses(geste: Geste, ajuster: (pose: Pose) => Pose): Geste {
  return {
    ...geste,
    cles: geste.cles.map((cle) => ({
      ...cle,
      pose: ajuster(cle.pose),
      ...(cle.par && { par: cle.par.map(({ part, pose }) => ({ part, pose: ajuster(pose) })) }),
    })),
  };
}

const pendAuCorps = (objet: Decor): boolean =>
  objet.type === 'tige' && 'os' in objet.de && objet.de.os === 'bassin';

function imposeLEcart({ decor = [] }: Geste): boolean {
  return decor.some(
    (objet) =>
      (DECORS_QUI_IMPOSENT_L_ECART.has(objet.type) && !pendAuCorps(objet)) ||
      (objet.type === 'barreFixe' && objet.poignees !== undefined),
  );
}

const toucheUnPied = (pose: Pose): boolean =>
  COTES.some((cote) => {
    const { main, avecLeBuste, avecLaTete } = brasDe(pose, cote);
    if (!main || avecLeBuste || avecLaTete) return false;
    return [pose.jambe, pose.jambeDroite].some(
      (jambe) =>
        jambe?.pied &&
        Math.hypot(...main.map((axe, i) => axe - jambe.pied![i])) < MAIN_PRES_DU_PIED,
    );
  });

export function tenueDUnSeulBloc(poses: Pose[], modele: Squelette): boolean {
  if (!poses.some(({ brasDroit }) => brasDroit)) return false;
  const ecarts = poses.map((pose) => {
    const { G, D } = modele.poser(pose).mains;
    return G.prise.distanceTo(D.prise);
  });
  return Math.max(...ecarts) - Math.min(...ecarts) < D_UN_SEUL_BLOC;
}

// WHY: une barre emmenée d'un côté garde sa place dans la salle. Seul l'écart des deux mains se compte
// depuis les épaules ; leur milieu, lui, appartient à la barre.
const resserrerAutourDuMilieu =
  (retrait: number) =>
  (pose: Pose): Pose => {
    const [gauche, droite] = COTES.map((cote) => brasDe(pose, cote).main?.[0]);
    if (gauche === undefined || droite === undefined) return pose;
    const demi = (gauche + droite) / 2;
    const [resserree] = resserrer(retrait)({ main: [demi, 0, 0] } as Bras).main!;
    return remplacerLesBras(pose, (bras) => {
      const [x, y, z] = bras.main!;
      return { ...bras, main: [x + resserree - demi, y, z] };
    });
  };

const resserrer =
  (retrait: number) =>
  (bras: Bras): Bras => {
    if (!bras.main) return bras;
    const [x, y, z] = bras.main;
    const part = MathUtils.smoothstep(Math.abs(x), PRISE.etroite, PRISE.large);
    return { ...bras, main: [x - Math.sign(x) * retrait * part, y, z] };
  };

// WHY: tous les gestes sont écrits pour les épaules d'Achille. Sur une statue plus étroite, la même prise
// est trop large : le bras part de biais et n'arrive plus à la barre. L'écart des mains se compte donc
// depuis l'épaule de chacun, comme en salle, sauf quand un appareil l'impose.
export function mettreALaCarrure(geste: Geste, squelette: Squelette): Geste {
  const retrait = EPAULE_DU_MODELE - Math.abs(squelette.pivot('brasHautG').x);
  const poses = geste.cles.flatMap(({ pose, par = [] }) => [pose, ...par.map((p) => p.pose)]);
  if (retrait < RETRAIT_NEGLIGEABLE || imposeLEcart(geste) || poses.some(toucheUnPied)) {
    return geste;
  }
  if (squelette.modele && tenueDUnSeulBloc(poses, squelette.modele)) {
    return ajusterLesPoses(geste, resserrerAutourDuMilieu(retrait));
  }
  return ajusterLesPoses(geste, (pose) => remplacerLesBras(pose, resserrer(retrait)));
}

// WHY: la barre portée par le corps se pose sur le relief de chaque statue. Les mains qui la tiennent se
// déplacent d'autant : sans elles, la barre toucherait le dos mais sortirait des poings.
export function poserLaBarreSurLeCorps(geste: Geste, squelette: Squelette): Geste {
  const { porte } = geste;
  if (!estUnAppui(porte)) return geste;
  const [hautDuModele, devantDuModele] = APPUIS_DU_MODELE[porte];
  return ajusterLesPoses(geste, (pose) => {
    const posee = squelette.poser(pose);
    const { position, rotation } = posee.os.get('thorax')!;
    const { y: haut, z: devant } = squelette
      .barrePortee(porte, posee)
      .sub(position)
      .applyQuaternion(rotation.clone().invert())
      .add(squelette.pivot('thorax'));
    return remplacerLesBras(pose, (bras) => {
      const { main, avecLeBuste, avecLaTete } = bras;
      if (!main || !avecLeBuste || avecLaTete) return bras;
      const [x, y, z] = main;
      if (Math.hypot(y - hautDuModele, z - devantDuModele) > SUR_LA_BARRE) return bras;
      return { ...bras, main: [x, y + haut - hautDuModele, z + devant - devantDuModele] };
    });
  });
}

export function mesurer(
  squelette: Squelette,
  posee: CorpsPose,
  bras: Bras,
  cote: Cote,
): Portee | null {
  if (!bras.main || bras.avecLaTete) return null;
  const but = new Vector3(...bras.main);
  but.x *= signeDe(cote);
  if (bras.avecLeBuste) {
    const { position, rotation } = posee.os.get('thorax')!;
    but.sub(squelette.pivot('thorax')).applyQuaternion(rotation).add(position);
  }
  const epaule = posee.os.get(`brasHaut${cote}`)!.position;
  return {
    epaule,
    but,
    distance: but.distanceTo(epaule),
    permise: squelette.portee(bras) * PRESQUE_TENDU,
  };
}

function hisserLeCorps(pose: Pose, squelette: Squelette): Pose {
  let hisse = pose;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const posee = squelette.poser(hisse);
    const manque = new Vector3();
    for (const cote of COTES) {
      const portee = mesurer(squelette, posee, brasDe(hisse, cote), cote);
      if (!portee || portee.distance <= portee.permise) continue;
      const { but, epaule, distance, permise } = portee;
      manque.addScaledVector(but.clone().sub(epaule), (1 - permise / distance) / COTES.length);
    }
    if (!manque.lengthSq()) return hisse;
    const [x, y, z] = hisse.bassin;
    hisse = { ...hisse, bassin: [x + manque.x, y + manque.y, z + manque.z] };
  }
  return hisse;
}

export function rapprocher({ epaule, but, distance }: Portee, voulue: number): Vector3 {
  const { x, y, z } = but.clone().sub(epaule);
  const facteur = Math.sqrt(
    Math.max(0, voulue ** 2 - x ** 2) / Math.max(1e-6, distance ** 2 - x ** 2),
  );
  if (Math.abs(x) > 0.8 * voulue) return but.clone().sub(epaule).setLength(voulue).add(epaule);
  return new Vector3(x, y * facteur, z * facteur).add(epaule);
}

export function ecrire(
  squelette: Squelette,
  posee: CorpsPose,
  bras: Bras,
  cote: Cote,
  lieu: Vector3,
): Bras {
  const main = lieu.clone();
  if (bras.avecLeBuste) {
    const { position, rotation } = posee.os.get('thorax')!;
    main.sub(position).applyQuaternion(rotation.clone().invert()).add(squelette.pivot('thorax'));
  }
  return { ...bras, main: [main.x * signeDe(cote), main.y, main.z] as Triplet };
}

function raccourcirLeChemin(poses: Pose[], squelette: Squelette): Pose[] {
  const posees = poses.map((pose) => squelette.poser(pose));
  const portees = COTES.map((cote) =>
    poses.map((pose, rang) => mesurer(squelette, posees[rang], brasDe(pose, cote), cote)),
  );
  const exces = Math.max(
    ...portees.flat().map((portee) => (portee ? portee.distance / portee.permise : 0)),
  );
  if (exces <= TOUT_AU_BOUT) return poses;
  const raccourcir = (part: number) =>
    part <= DEBUT_DU_RACCOURCI
      ? part
      : MathUtils.mapLinear(part, DEBUT_DU_RACCOURCI, exces, DEBUT_DU_RACCOURCI, TOUT_AU_BOUT);
  return poses.map((pose, rang) =>
    remplacerLesBras(pose, (bras, cote) => {
      const portee = portees[COTES.indexOf(cote)][rang];
      if (!portee || bras.fixe) return bras;
      const part = portee.distance / portee.permise;
      if (part <= DEBUT_DU_RACCOURCI) return bras;
      const lieu = rapprocher(portee, raccourcir(part) * portee.permise);
      return ecrire(squelette, posees[rang], bras, cote, lieu);
    }),
  );
}

function estSuspendu(pose: Pose, squelette: Squelette, barreFixe: boolean): boolean {
  if (aUnPiedPose(pose)) return false;
  const posee = squelette.poser(pose);
  return COTES.some((cote) => {
    const bras = brasDe(pose, cote);
    const portee = (barreFixe || bras.fixe) && mesurer(squelette, posee, bras, cote);
    return !!portee && portee.but.y - portee.epaule.y > AU_DESSUS_DE_L_EPAULE;
  });
}

// WHY: une barre fixe ne descend pas : c'est le corps suspendu qui se place à la longueur de ses bras. Une
// barre tenue, elle, monte moins haut dans des bras plus courts, et le geste entier se resserre d'autant,
// sans quoi les coudes seraient tendus bien avant la fin de la poussée.
export function mettreALaPortee(
  poses: Pose[],
  { decor = [] }: Geste,
  squelette: Squelette,
): Pose[] {
  const retrait = EPAULE_DU_MODELE - Math.abs(squelette.pivot('brasHautG').x);
  if (retrait < RETRAIT_NEGLIGEABLE) return poses;
  const barreFixe = decor.some(({ type }) => type === 'barreFixe');
  const suspendus = poses.map((pose) => estSuspendu(pose, squelette, barreFixe));
  if (suspendus.some(Boolean)) {
    return poses.map((pose, rang) => (suspendus[rang] ? hisserLeCorps(pose, squelette) : pose));
  }
  let ajustees = poses;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    ajustees = raccourcirLeChemin(ajustees, squelette);
  }
  return ajustees;
}
