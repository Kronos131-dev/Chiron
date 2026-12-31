import { Vector3 } from 'three';
import type { Piece } from './accessoires';
import type { Bloc } from './peau-d-appui';
import type { CorpsPose, Squelette } from './pose';

const ENTRE_DEUX_POINTS_DE_PEAU = 0.012;

// WHY: mesuré tout autour d'une pièce, l'écart se trompe dès qu'elle entre dans le corps : le point de peau le
// plus proche n'est plus celui qu'elle a traversé. Une charge tenue devant soi se juge donc de face : à chaque
// endroit qu'elle couvre, on compare sa profondeur à celle de la peau.
export function jourDevantSoi(
  squelette: Squelette,
  posee: CorpsPose,
  pieces: Piece[],
  blocs: Bloc[],
): number {
  const couloirs = pieces.map(({ de, a, rayon }) => {
    const x = a.x - de.x;
    const y = a.y - de.y;
    const carre = x * x + y * y || 1;
    const portee = Math.max(rayon, ENTRE_DEUX_POINTS_DE_PEAU);
    return (lieu: Vector3): number => {
      const part = ((lieu.x - de.x) * x + (lieu.y - de.y) * y) / carre;
      if (part < 0 || part > 1) return Infinity;
      const deCote = Math.hypot(lieu.x - de.x - part * x, lieu.y - de.y - part * y);
      return deCote > portee ? Infinity : de.z + part * (a.z - de.z) - rayon - lieu.z;
    };
  });
  let jour = Infinity;
  for (const bloc of blocs) {
    squelette.parcourirLaPeau(posee, bloc, (lieu) => {
      for (const jourSur of couloirs) jour = Math.min(jour, jourSur(lieu));
    });
  }
  return jour;
}
