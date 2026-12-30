import { MathUtils } from 'three';

import { Bras, Triplet } from './pose';

const AU_PLUS_LOIN_DERRIERE = -120;
const ENCORE_DANS_LE_PLAN = 0.35;
const COUDE_A_L_ENVERS = -30;

export type BrasEnDirections = Pick<Bras, 'bras' | 'avant'>;

const enUnTour = (degres: number, depuis: number) =>
  MathUtils.euclideanModulo(degres - depuis, 360) + depuis;

interface Plan {
  tour: number;
  dehors: number;
  net: boolean;
}

// WHY: vu de profil, un bras tourne autour de l'épaule de 60° en arrière à 180° au-dessus de la tête, et
// toujours par l'avant : derrière, l'omoplate l'arrête. Compter ce tour en degrés, de derrière à en haut,
// interdit le chemin le plus court quand il passe par là où aucune épaule ne passe.
const dansLePlan = ([x, y, z]: Triplet, depuis: number): Plan => {
  const longueur = Math.hypot(x, y, z);
  return {
    tour: enUnTour(MathUtils.radToDeg(Math.atan2(z, -y)), depuis),
    dehors: x / longueur,
    net: Math.hypot(y, z) / longueur > ENCORE_DANS_LE_PLAN,
  };
};

const horsDuPlan = (tour: number, dehors: number): Triplet => {
  const angle = MathUtils.degToRad(tour);
  const reste = Math.sqrt(Math.max(0, 1 - dehors * dehors));
  return [dehors, -Math.cos(angle) * reste, Math.sin(angle) * reste];
};

export const tourDuBras = (a: Triplet, b: Triplet): number => {
  const [de, vers] = [a, b].map((axe) => dansLePlan(axe, AU_PLUS_LOIN_DERRIERE));
  return de.net && vers.net ? Math.abs(vers.tour - de.tour) : 0;
};

// WHY: un bras tendu sur le côté n'est ni devant ni derrière. Son tour ne veut rien dire et prend donc
// celui de l'autre bout du trajet, sans quoi un bras descendu de la tempe plongeait dans le sol.
const accorder = ([a, b]: Plan[]): [Plan, Plan] => [
  a.net || !b.net ? a : { ...a, tour: b.tour },
  b.net || !a.net ? b : { ...b, tour: a.tour },
];

export const tournerLeBras = (
  a: BrasEnDirections,
  b: BrasEnDirections,
  part: number,
): BrasEnDirections => {
  const [de, vers] = accorder([a, b].map(({ bras }) => dansLePlan(bras!, AU_PLUS_LOIN_DERRIERE)));
  const tour = MathUtils.lerp(de.tour, vers.tour, part);
  const bras = horsDuPlan(tour, MathUtils.lerp(de.dehors, vers.dehors, part));
  if (!a.avant || !b.avant) return { bras };
  const [plie, deplie] = accorder(
    [a, b].map(({ avant }, rang): Plan => {
      const depuis = (rang ? vers : de).tour;
      const plan = dansLePlan(avant!, depuis + COUDE_A_L_ENVERS);
      return { ...plan, tour: plan.tour - depuis };
    }),
  );
  const pli = MathUtils.lerp(plie.tour, deplie.tour, part);
  return {
    bras,
    avant: horsDuPlan(tour + pli, MathUtils.lerp(plie.dehors, deplie.dehors, part)),
  };
};
