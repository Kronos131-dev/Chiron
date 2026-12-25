import { ExerciceDemontrable, demonstrationDe } from './gestes';
import type { MusclesVises } from './statue';

export type ExerciceMontre = ExerciceDemontrable & MusclesVises;

export function nomDeLaPose(exercice: ExerciceMontre): string | null {
  const demonstration = demonstrationDe(exercice);
  if (!demonstration) return null;
  const { geste, charge } = demonstration;
  return `${geste}-${charge}-${exercice.musclePrincipal?.toLowerCase() ?? 'corps'}`;
}

export function imageDeLaPose(exercice: ExerciceMontre): string | null {
  const nom = nomDeLaPose(exercice);
  return nom && `/images/poses/${nom}.webp`;
}
