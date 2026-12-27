// WHY: chaque pièce a été rendue par une caméra orthographique tournée de 47 degrés autour de la
// barre. Glisser une pièce d'un mètre le long de l'axe la déplace donc toujours d'autant à l'image.
const AXE_X = 0.7314;
const AXE_Y = 0.1338;

export interface Cadre {
  largeur: number;
  hauteur: number;
  origineX: number;
  origineY: number;
}

export interface Place {
  gauche: number;
  haut: number;
  largeur: number;
}

export function projeter(cadre: Cadre, cote: number, position: number, echelle = 1): Place {
  const taille = cote * echelle;
  const glissement = position * echelle;
  return {
    gauche: ((cadre.origineX + glissement * AXE_X - taille / 2) / cadre.largeur) * 100,
    haut: ((cadre.origineY + glissement * AXE_Y - taille / 2) / cadre.hauteur) * 100,
    largeur: (taille / cadre.largeur) * 100,
  };
}

export function nomDuDisque(poids: number): string {
  return `disque-${String(poids).replace('.', '_')}`;
}
