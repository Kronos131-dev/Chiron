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

// WHY: ce calcul revient plus de mille fois par image. Il écrit dans des vecteurs réservés une fois pour
// toutes, sans rien laisser à ramasser derrière lui.
export function repousser(point: Vector3, { de, a, rayons }: Obstacle, epaisseur: number): void {
  axe.copy(a).sub(de);
  const part = Math.min(1, Math.max(0, ecart.copy(point).sub(de).dot(axe) / (axe.lengthSq() || 1)));
  axe.multiplyScalar(part).add(de);
  ecart.copy(point).sub(axe);
  const distance = ecart.length();
  const ouvert = rayons[0] + (rayons[1] - rayons[0]) * part + epaisseur;
  if (distance < ouvert && distance > 0) point.copy(axe).addScaledVector(ecart, ouvert / distance);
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
