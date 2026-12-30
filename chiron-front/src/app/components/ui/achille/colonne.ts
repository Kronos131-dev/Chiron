import { MathUtils, Vector3 } from 'three';
import type { Souplesse } from './geste';
import type { Bras, Cote, Pose, Squelette } from './pose';

const COTES = ['G', 'D'] as const;
const MAIN_AU_REPOS = 0.4;
const MAIN_QUI_TRAVAILLE = 0.2;
const TETE_QUI_COMPENSE = 0.7;
const BASSIN_QUI_COMPENSE = 0.55;
const TETE_QUI_SUIT = 1 - BASSIN_QUI_COMPENSE;
const BORNES = { torsion: 24, flanc: 14, dos: 12 };

interface Ligne {
  torsion: number;
  flanc: number;
  dos: number;
}

const signeDe = (cote: Cote) => (cote === 'G' ? 1 : -1);
const moyenne = (valeurs: number[]) => valeurs.reduce((a, b) => a + b, 0) / valeurs.length;

// WHY: la main se lit depuis l'épaule, dans le repère du buste et en longueurs de bras : un même geste
// donne alors les mêmes nombres sur les deux statues, quelle que soit leur carrure.
function lireLaMain(pose: Pose, cote: Cote, squelette: Squelette): Vector3 {
  const { os, mains } = squelette.poser(pose);
  const bras: Bras = cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras;
  return mains[cote].prise
    .clone()
    .sub(os.get(`brasHaut${cote}`)!.position)
    .applyQuaternion(os.get('thorax')!.rotation.clone().invert())
    .divideScalar(squelette.portee(bras));
}

function course(lieux: Vector3[]): number {
  return Math.max(...lieux.map((lieu) => lieu.distanceTo(lieux[0])));
}

function suivreLesMains(
  { tourne = 0, penche = 0, contrepoids = 0, ouvre = 0, redresse = 0 }: Souplesse,
  mains: { cote: Cote; lieu: Vector3 }[],
): Ligne {
  const deCote = (mesure: (lieu: Vector3, cote: Cote) => number) =>
    mains.reduce((somme, { cote, lieu }) => somme + signeDe(cote) * mesure(lieu, cote), 0);
  const levee = ({ y }: Vector3) => MathUtils.smoothstep(y, 0.15, 0.95);
  const lieux = mains.map(({ lieu }) => lieu);
  return {
    torsion: tourne * deCote(({ z }) => MAIN_AU_REPOS - z),
    flanc:
      penche * deCote(levee) +
      contrepoids * deCote(({ x }, cote) => Math.max(0, x * signeDe(cote))),
    dos:
      ouvre * (moyenne(lieux.map(({ z }) => z)) - MAIN_AU_REPOS) -
      redresse * moyenne(lieux.map(levee)),
  };
}

// WHY: un dos qui s'arrondit fait rouler le bassin en arrière, un dos qui s'ouvre le fait basculer en
// avant. Les épaules restent ainsi où elles étaient : sans ce couplage, elles avanceraient de trois
// centimètres et le bras n'arriverait plus au bout de sa course.
function plier(pose: Pose, ligne: Ligne): Pose {
  const borner = (angle: keyof Ligne) =>
    MathUtils.clamp(ligne[angle], -BORNES[angle], BORNES[angle]);
  const [torsion, flanc, dos] = [borner('torsion'), borner('flanc'), borner('dos')];
  return {
    ...pose,
    torsion: (pose.torsion ?? 0) + torsion,
    flanc: (pose.flanc ?? 0) + flanc,
    dos: (pose.dos ?? 0) + dos,
    penche: (pose.penche ?? 0) - BASSIN_QUI_COMPENSE * dos,
    regard: (pose.regard ?? 0) - TETE_QUI_COMPENSE * torsion,
    oreille: (pose.oreille ?? 0) - TETE_QUI_COMPENSE * flanc,
    tete: (pose.tete ?? 0) - TETE_QUI_SUIT * dos,
  };
}

// WHY: le dos n'est pas une planche. Quand une main tire, son épaule recule et les côtes tournent avec
// elle ; quand elle pousse, l'épaule la suit devant ; un bras levé creuse le flanc opposé. Un geste qui
// demande au contraire un tronc immobile n'a pas de souplesse, et rien ne bouge ici.
export function assouplirLaColonne(
  poses: Pose[],
  souplesse: Souplesse | undefined,
  squelette: Squelette,
): Pose[] {
  if (!souplesse) return poses;
  const lieux = COTES.map((cote) => poses.map((pose) => lireLaMain(pose, cote, squelette)));
  const actives = COTES.filter((_, rang) => course(lieux[rang]) > MAIN_QUI_TRAVAILLE);
  if (!actives.length) return poses;
  const lignes = poses.map((_, rang) =>
    suivreLesMains(
      souplesse,
      actives.map((cote) => ({ cote, lieu: lieux[COTES.indexOf(cote)][rang] })),
    ),
  );
  return poses.map((pose, rang) => plier(pose, lignes[rang]));
}

// WHY: quand les coudes doivent rester immobiles, le buste ne peut pas bouger pendant la répétition. Il
// se penche une fois pour toutes, à l'opposé de la charge.
export function contrebalancer(
  poses: Pose[],
  souplesse: Souplesse | undefined,
  squelette: Squelette,
): Pose[] {
  const souples = assouplirLaColonne(poses, souplesse, squelette);
  if (souples === poses) return poses;
  const ecart = (angle: keyof Ligne) =>
    moyenne(souples.map((pose, rang) => (pose[angle] ?? 0) - (poses[rang][angle] ?? 0)));
  const ligne = { torsion: ecart('torsion'), flanc: ecart('flanc'), dos: ecart('dos') };
  return poses.map((pose) => plier(pose, ligne));
}
