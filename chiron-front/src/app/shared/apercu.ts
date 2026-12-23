import { ApercuExercice } from '../service/chiron-api';
import { I18nService } from '../service/i18n.service';

export function dosageDe(
  { nbSeries, repsMin, repsMax, dureeMin }: ApercuExercice,
  i18n: I18nService,
): string {
  if (dureeMin > 0) return `${Math.round(dureeMin)} min`;
  if (!repsMax) return i18n.pluriel('today.series', nbSeries);
  return `${nbSeries} × ${repsMin === repsMax ? repsMax : `${repsMin}-${repsMax}`}`;
}
