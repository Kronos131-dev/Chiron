import { I18nService } from '../service/i18n.service';
import { Quantite, UniteMenagere } from '../shared/nutrition';
import { nombreLisible } from './nombre';

const PLURIEL_A_PARTIR_DE = 2;
const S_ACCORDENT: UniteMenagere[] = ['PIECE', 'PORTION'];

export function quantiteLisible({ quantite, unite }: Quantite, i18n: I18nService): string {
  const pluriel = quantite >= PLURIEL_A_PARTIR_DE && S_ACCORDENT.includes(unite);
  const nombre = nombreLisible(quantite, i18n.lang(), 2);
  return `${nombre}\u00a0${i18n.t(`nutrition.unite${pluriel ? 's' : ''}.${unite}`)}`;
}
