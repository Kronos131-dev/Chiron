import { Vector3 } from 'three';
import { dehorsDe, FaceDuBuste } from './contours';
import type { Decor, Geste } from './geste';
import type { CorpsPose, Squelette, Triplet } from './pose';

export const HAUTEUR_DE_LA_SELLERIE = 0.07;
const MOUSSE_ECRASEE = 0.006;
const DEMI_COUSSIN = 0.13;
const CREUX_DES_REINS = 0.05;
const DROITE = new Vector3(1, 0, 0);

type Banc = Extract<Decor, { type: 'banc' }>;
type Coussin = Banc & { contre: FaceDuBuste };

const estUnCoussinRegle = (decor: Decor): decor is Coussin =>
  decor.type === 'banc' && !!decor.contre;

// WHY: le dos se plie, donc une poitrine n'avance pas pareil à chaque pose. Le coussin se règle sur la peau
// telle qu'elle est posée, et non sur un relief relevé debout.
function peauEnFace(face: FaceDuBuste, posee: CorpsPose, squelette: Squelette): Vector3[] {
  const points: Vector3[] = [];
  const auDessusDesHanches = squelette.pivot('bassin').y + CREUX_DES_REINS;
  for (const bloc of ['haut', 'reins', 'bassin'] as const) {
    squelette.parcourirLaPeau(posee, bloc, (lieu, auRepos) => {
      const enFace = auRepos.z * dehorsDe(face) > 0 && Math.abs(auRepos.x) < DEMI_COUSSIN;
      if (enFace && auRepos.y > auDessusDesHanches) points.push(lieu.clone());
    });
  }
  return points;
}

// WHY: en salle, le coussin d'une machine se règle à la taille de chacun. Posé à un endroit fixe, il
// toucherait la poitrine d'une statue et laisserait cinq centimètres de vide devant l'autre.
function regler(coussin: Coussin, posees: CorpsPose[], squelette: Squelette): Coussin {
  const pied = new Vector3(...coussin.de);
  const axe = new Vector3(...coussin.a).sub(pied);
  const longueur = axe.length();
  axe.normalize();
  const versLeCorps = axe.clone().cross(DROITE).multiplyScalar(dehorsDe(coussin.contre));
  const ecarts = posees
    .flatMap((posee) => peauEnFace(coussin.contre, posee, squelette))
    .map((point) => point.sub(pied))
    .filter((point) => point.dot(axe) >= 0 && point.dot(axe) <= longueur)
    .map((point) => point.dot(versLeCorps));
  if (!ecarts.length) return coussin;
  const avance = Math.min(...ecarts) - HAUTEUR_DE_LA_SELLERIE / 2 + MOUSSE_ECRASEE;
  const avancer = (lieu: Triplet) =>
    new Vector3(...lieu).addScaledVector(versLeCorps, avance).toArray();
  return { ...coussin, de: avancer(coussin.de), a: avancer(coussin.a) };
}

export const reglerLesCoussins = (
  geste: Geste,
  posees: CorpsPose[],
  squelette: Squelette,
): Geste => ({
  ...geste,
  ...(geste.decor && {
    decor: geste.decor.map((decor) =>
      estUnCoussinRegle(decor) ? regler(decor, posees, squelette) : decor,
    ),
  }),
});
