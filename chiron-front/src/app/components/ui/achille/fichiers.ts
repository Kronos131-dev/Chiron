import type { Statue } from '../../../shared/statue';

export const FICHIERS_DES_CORPS: Record<Statue, string> = {
  achille: '/images/achille/achille-v4.bin',
  atalante: '/images/achille/atalante-v2.bin',
};
export const FICHIER_DU_RELIEF = '/images/achille/relief-v2.webp';

export function fichiersDuModele(statue: Statue): string[] {
  const corps = FICHIERS_DES_CORPS[statue];
  return statue === 'achille' ? [corps, FICHIER_DU_RELIEF] : [corps];
}
