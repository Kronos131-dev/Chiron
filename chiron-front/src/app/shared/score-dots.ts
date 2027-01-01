// WHY: jumeau exact de ScoreDots.java (formule DOTS de Tim Konertz, 2019), pour que l'aperçu en
// direct dans la modale du Trésor corresponde au centième près au calcul serveur.
export type SexeScore = 'HOMME' | 'FEMME' | 'AUTRE' | null | undefined;

const POIDS_MIN = 40;
const POIDS_MAX_HOMME = 210;
const POIDS_MAX_FEMME = 150;

const COEFFS_HOMME = [-0.000001093, 0.0007391293, -0.1918759221, 24.0900756, -307.75076] as const;
const COEFFS_FEMME = [-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288] as const;

function polynome(
  poidsCorps: number,
  max: number,
  [a, b, c, d, e]: readonly [number, number, number, number, number],
): number {
  const m = Math.max(POIDS_MIN, Math.min(max, poidsCorps));
  return 500 / ((((a * m + b) * m + c) * m + d) * m + e);
}

export function coefficientDots(poidsCorps: number | null | undefined, sexe: SexeScore): number {
  if (!poidsCorps || poidsCorps <= 0) return 0;
  if (sexe === 'FEMME') return polynome(poidsCorps, POIDS_MAX_FEMME, COEFFS_FEMME);
  if (sexe === 'AUTRE') {
    return (
      0.5 *
      (polynome(poidsCorps, POIDS_MAX_HOMME, COEFFS_HOMME) +
        polynome(poidsCorps, POIDS_MAX_FEMME, COEFFS_FEMME))
    );
  }
  return polynome(poidsCorps, POIDS_MAX_HOMME, COEFFS_HOMME);
}

export function scoreDots(
  rm1: number | null | undefined,
  poidsCorps: number | null | undefined,
  sexe: SexeScore,
): number {
  if (!rm1 || rm1 <= 0 || !poidsCorps || poidsCorps <= 0) return 0;
  return rm1 * coefficientDots(poidsCorps, sexe);
}

export function rm1PourScoreDots(
  scoreCible: number,
  poidsCorps: number | null | undefined,
  sexe: SexeScore,
): number {
  const coeff = coefficientDots(poidsCorps, sexe);
  if (scoreCible <= 0 || coeff <= 0) return 0;
  return scoreCible / coeff;
}
