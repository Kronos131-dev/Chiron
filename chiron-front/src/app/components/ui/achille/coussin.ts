import { Vector3 } from 'three';
import { Contour, dehorsDe, FaceDuBuste } from './contours';
import type { Decor, Geste } from './geste';
import type { CorpsPose, Squelette, Triplet } from './pose';

export const HAUTEUR_DE_LA_SELLERIE = 0.07;
const MOUSSE_ECRASEE = 0.008;
const DROITE = new Vector3(1, 0, 0);

type Banc = Extract<Decor, { type: 'banc' }>;
type Coussin = Banc & { contre: FaceDuBuste };

const estUnCoussinRegle = (decor: Decor): decor is Coussin =>
  decor.type === 'banc' && !!decor.contre;

function reliefPose({ bas, pas, z }: Contour, { os }: CorpsPose, squelette: Squelette): Vector3[] {
  const { position, rotation } = os.get('thorax')!;
  const pivot = squelette.pivot('thorax');
  return z.map((avancee, rang) =>
    new Vector3(0, bas + rang * pas, avancee).sub(pivot).applyQuaternion(rotation).add(position),
  );
}

// WHY: en salle, le coussin d'une machine se règle à la taille de chacun. Posé à un endroit fixe, il
// toucherait la poitrine d'une statue et laisserait cinq centimètres de vide devant l'autre.
function regler(coussin: Coussin, posees: CorpsPose[], squelette: Squelette): Coussin {
  const contour = squelette.contours?.[coussin.contre];
  if (!contour) return coussin;
  const pied = new Vector3(...coussin.de);
  const axe = new Vector3(...coussin.a).sub(pied);
  const longueur = axe.length();
  axe.normalize();
  const versLeCorps = axe.clone().cross(DROITE).multiplyScalar(dehorsDe(coussin.contre));
  const ecarts = posees
    .flatMap((posee) => reliefPose(contour, posee, squelette))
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
