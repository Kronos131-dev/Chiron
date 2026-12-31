import type { Vector3 } from 'three';
import type { CorpsPose, Cote } from './pose';

export const RAYON_DE_LA_POIGNEE = 0.0145;
export const DEMI_POIGNEE = 0.065;
export const HAUTEUR_DU_TRIANGLE = 0.13;
export const HAUTEUR_DE_L_ATTACHE = 0.03;
export const RAYON_DE_LA_CORDE = 0.0125;
const BRIN_DE_CORDE = 0.31;
const RAYON_DU_POING = 0.036;
const RAYON_DU_MONTANT = 0.008;
const RAYON_DU_CABLE = 0.006;

// WHY: un haltère de musculation montre deux têtes de part et d'autre de la main : c'est la tête, et non la
// main, qui vient toucher le corps.
export const TETE_D_HALTERE = { rayon: 0.056, demiLongueur: 0.0375, ecartDeLaMain: 0.1 };

export type Accessoire =
  | 'barre'
  | 'corde'
  | 'etrier'
  | 'poignees'
  | 'triangle'
  | 'leviers'
  | 'halteres';

export interface Piece {
  de: Vector3;
  a: Vector3;
  rayon: number;
  boutsPlats?: boolean;
}

type Mains = CorpsPose['mains'];

export function noeudDeLaCorde({ G, D }: Mains, milieu: Vector3, versLAncre: Vector3): Vector3 {
  const ecart = G.prise.distanceTo(D.prise) / 2;
  const montee = Math.sqrt(Math.max(0.01, BRIN_DE_CORDE ** 2 - ecart ** 2));
  return milieu.clone().addScaledVector(versLAncre, montee);
}

export function sommetDeLEtrier(
  { G: { prise, axe } }: Mains,
  milieu: Vector3,
  versLAncre: Vector3,
): Vector3 {
  const montee = (Math.abs(prise.x) * Math.hypot(axe.y, axe.z)) / Math.max(0.3, Math.abs(axe.x));
  return milieu.clone().addScaledVector(versLAncre, montee);
}

// WHY: ce n'est pas la main qui touche la poitrine, c'est ce qu'elle tient : une barre droite, l'arceau qui
// relie deux poignées, l'angle d'un triangle. Ces pièces ont les cotes que dessinent les agrès.
export function piecesTenues(accessoire: Accessoire, { G, D }: Mains, ancre?: Vector3): Piece[] {
  const mains = [G, D];
  const poings = mains.map(({ poignet, prise }) => ({
    de: poignet,
    a: prise,
    rayon: RAYON_DU_POING,
  }));
  const poignees = mains.map(({ prise, axe }) => ({
    de: prise.clone().addScaledVector(axe, DEMI_POIGNEE),
    a: prise.clone().addScaledVector(axe, -DEMI_POIGNEE),
    rayon: RAYON_DE_LA_POIGNEE,
  }));
  if (accessoire === 'halteres') {
    const { rayon, demiLongueur, ecartDeLaMain } = TETE_D_HALTERE;
    return mains.flatMap(({ prise, axe }) =>
      [1, -1].map((sens) => {
        const centre = prise.clone().addScaledVector(axe, sens * ecartDeLaMain);
        return {
          de: centre.clone().addScaledVector(axe, demiLongueur),
          a: centre.addScaledVector(axe, -demiLongueur),
          rayon,
          boutsPlats: true,
        };
      }),
    );
  }
  if (!ancre) return [...poings, ...poignees];
  const milieu = G.prise.clone().add(D.prise).divideScalar(2);
  const versLAncre = ancre.clone().sub(milieu).normalize();
  const cable = (depuis: Vector3) => ({ de: depuis, a: ancre, rayon: RAYON_DU_CABLE });
  if (accessoire === 'barre') {
    return [...poings, { de: G.prise, a: D.prise, rayon: RAYON_DE_LA_POIGNEE }, cable(milieu)];
  }
  if (accessoire === 'corde' || accessoire === 'etrier') {
    const attacher = accessoire === 'corde' ? noeudDeLaCorde : sommetDeLEtrier;
    const rayon = accessoire === 'corde' ? RAYON_DE_LA_CORDE : RAYON_DE_LA_POIGNEE;
    const noeud = attacher({ G, D }, milieu, versLAncre);
    const brins = mains.map(({ prise }) => ({ de: noeud, a: prise, rayon }));
    return [...(accessoire === 'corde' ? [] : poings), ...brins, cable(noeud)];
  }
  if (accessoire === 'triangle') {
    const noeud = milieu.addScaledVector(versLAncre, HAUTEUR_DU_TRIANGLE);
    const montants = poignees.flatMap(({ de, a }) =>
      [de, a].map((bout) => ({ de: noeud, a: bout, rayon: RAYON_DU_MONTANT })),
    );
    return [...poings, ...poignees, ...montants, cable(noeud)];
  }
  const [gauche, droite] = poignees;
  return [
    ...poings,
    ...poignees,
    { de: gauche.de, a: droite.de, rayon: RAYON_DE_LA_POIGNEE },
    { de: gauche.a, a: droite.a, rayon: RAYON_DE_LA_POIGNEE },
    cable(milieu.addScaledVector(versLAncre, HAUTEUR_DE_L_ATTACHE)),
  ];
}

export const RAYON_DU_COUSSIN = 0.045;
const LE_LONG_DE_L_AVANT_BRAS = [-0.05, 0.2];

export function repereDuCoude({ os, mains }: CorpsPose, cote: Cote) {
  const coude = os.get(`avantHaut${cote}`)!.position;
  const versLaMain = mains[cote].poignet.clone().sub(coude).normalize();
  const bras = coude.clone().sub(os.get(`brasHaut${cote}`)!.position);
  const dehors = versLaMain.clone().cross(bras).normalize();
  return { coude, versLaMain, dehors: cote === 'G' ? dehors : dehors.negate() };
}

// WHY: à la machine à élévations, un long coussin prend le bas du bras, le coude et l'avant-bras. C'est lui
// qui porte la charge ; la main ne fait que tenir une poignée.
export function coussinDuCoude(corps: CorpsPose, cote: Cote, horsDuCoude: number): Piece {
  const { coude, versLaMain, dehors } = repereDuCoude(corps, cote);
  const [de, a] = LE_LONG_DE_L_AVANT_BRAS.map((avance) =>
    coude.clone().addScaledVector(dehors, horsDuCoude).addScaledVector(versLaMain, avance),
  );
  return { de, a, rayon: RAYON_DU_COUSSIN };
}

export function jourAutourDe({ de, a, rayon, boutsPlats }: Piece): (lieu: Vector3) => number {
  const axe = a.clone().sub(de);
  const longueur = Math.max(axe.length(), 1e-6);
  axe.divideScalar(longueur);
  const depuis = axe.clone();
  return (lieu) => {
    depuis.copy(lieu).sub(de);
    if (boutsPlats) {
      const long = depuis.dot(axe);
      const autour = depuis.addScaledVector(axe, -long).length() - rayon;
      const auBout = Math.max(-long, long - longueur);
      return autour > 0 && auBout > 0 ? Math.hypot(autour, auBout) : Math.max(autour, auBout);
    }
    const long = Math.min(longueur, Math.max(0, depuis.dot(axe)));
    return depuis.addScaledVector(axe, -long).length() - rayon;
  };
}
