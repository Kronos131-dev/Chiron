import { Quaternion, Vector3 } from 'three';

type Triplet = [number, number, number];

export interface Volume {
  os: string;
  de: Triplet;
  a: Triplet;
  rayons: [number, number];
}

export interface Obstacle {
  de: Vector3;
  a: Vector3;
  rayons: [number, number];
}

interface Repere {
  position: Vector3;
  rotation: Quaternion;
}

const axe = new Vector3();
const ecart = new Vector3();
const dehors = new Vector3();
const SORTIE_EN_BIAIS = 0.05;

// WHY: ce calcul revient plus de mille fois par image. Il écrit dans des vecteurs réservés une fois pour
// toutes, sans rien laisser à ramasser derrière lui.
// Un point peut se trouver plus près de l'autre face du volume que de la sienne : un pan de jupe pris dans
// la cuisse ressortirait dessous. Le sens de sortie dit alors de quel côté est le dehors : en travers du
// volume, ou droit devant quand le point en a déjà passé le bout.
export function repousser(
  point: Vector3,
  { de, a, rayons }: Obstacle,
  epaisseur: number,
  sortie?: Vector3,
): void {
  axe.copy(a).sub(de);
  const longueur = axe.lengthSq() || 1;
  const part = Math.min(1, Math.max(0, ecart.copy(point).sub(de).dot(axe) / longueur));
  const ouvert = rayons[0] + (rayons[1] - rayons[0]) * part + epaisseur;
  if (sortie) {
    const leLong = sortie.dot(axe);
    const parLeBout = (part === 0 && leLong < 0) || (part === 1 && leLong > 0);
    dehors.copy(sortie).addScaledVector(axe, parLeBout ? 0 : -leLong / longueur);
  }
  axe.multiplyScalar(part).add(de);
  ecart.copy(point).sub(axe);
  const distance = ecart.length();
  if (distance >= ouvert || distance === 0) return;
  if (!sortie || dehors.lengthSq() < SORTIE_EN_BIAIS) {
    point.copy(axe).addScaledVector(ecart, ouvert / distance);
    return;
  }
  const avance = ecart.dot(dehors.normalize());
  const aFranchir = Math.sqrt(avance * avance + ouvert * ouvert - distance * distance) - avance;
  point.addScaledVector(dehors, aFranchir);
}

export function enfoncement(point: Vector3, volume: Obstacle, epaisseur: number): number {
  const sorti = point.clone();
  repousser(sorti, volume, epaisseur);
  return sorti.distanceTo(point);
}

export function dresserLesVolumes(
  volumes: readonly Volume[],
  os: ReadonlyMap<string, Repere>,
  pivot: (nom: string) => Vector3,
): Obstacle[] {
  return volumes.map(({ os: nom, de, a, rayons }) => {
    const { position, rotation } = os.get(nom)!;
    const origine = pivot(nom);
    const placer = (lieu: Triplet) =>
      new Vector3(...lieu).sub(origine).applyQuaternion(rotation).add(position);
    return { de: placer(de), a: placer(a), rayons };
  });
}

// WHY: d'un volume à l'autre, le corps est creux. Le repousser deux fois de suite suffit pour qu'un
// point sorti du ventre ne retombe pas dans la hanche.
export function sortirDuCorps(
  point: Vector3,
  corps: readonly Obstacle[],
  epaisseur: number,
): Vector3 {
  const sorti = point.clone();
  for (let passe = 0; passe < 2; passe++) {
    for (const volume of corps) repousser(sorti, volume, epaisseur);
  }
  return sorti.sub(point);
}
