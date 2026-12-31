import { MathUtils, Vector3 } from 'three';

const DE_COTE = new Vector3(1, 0, 0);

// WHY: la machine se règle à la taille de chacun. Le levier garde sa longueur du début à la fin de la
// répétition : son axe est donc à égale distance des deux mains, au plus près de l'endroit dessiné.
export function aEgaleDistance(centre: Vector3, depart: Vector3, fin: Vector3): Vector3 {
  const corde = fin.clone().sub(depart).setX(0).normalize();
  const milieu = depart.clone().add(fin).divideScalar(2);
  return centre.clone().addScaledVector(corde, milieu.sub(centre).dot(corde));
}

export const surLArc = (centre: Vector3, depart: Vector3, fin: Vector3, part: number): Vector3 => {
  const [a, b] = [depart, fin].map((lieu) => lieu.clone().sub(centre).setX(0));
  const angle = a.angleTo(b) * Math.sign(a.clone().cross(b).x || 1);
  const x = MathUtils.lerp(depart.x, fin.x, part);
  return a
    .applyAxisAngle(DE_COTE, angle * part)
    .add(centre)
    .setX(x);
};
