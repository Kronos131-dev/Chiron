import { ExerciceDemontrable, demonstrationDe } from './gestes';
import type { MusclesVises, Statue } from './statue';

export type ExerciceMontre = ExerciceDemontrable & MusclesVises;

export function nomDeLaPose(exercice: ExerciceMontre): string | null {
  const demonstration = demonstrationDe(exercice);
  if (!demonstration) return null;
  const { geste, charge } = demonstration;
  return `${geste}-${charge}-${exercice.musclePrincipal?.toLowerCase() ?? 'corps'}`;
}

const DOSSIERS_DES_POSES: Record<Statue, string> = {
  achille: '/images/poses',
  atalante: '/images/poses-atalante',
};

export function imageDeLaPose(exercice: ExerciceMontre, statue: Statue): string | null {
  const nom = nomDeLaPose(exercice);
  return nom && `${DOSSIERS_DES_POSES[statue]}/${nom}.webp`;
}
