import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NutritionPoint, NutritionStats } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { MACROS_AFFICHEES } from '../../../shared/nutrition';
import { Chargement } from '../../../util/chargement';
import { jourIso } from '../../../util/dates';
import { Anneau } from '../../ui/anneau/anneau';
import { BarreMacro } from '../../ui/barre-macro/barre-macro';
import { Bouton } from '../../ui/bouton/bouton';
import { ChiffreVivant } from '../../ui/chiffre-vivant/chiffre-vivant';

@Component({
  selector: 'app-carte-nutrition',
  imports: [Anneau, BarreMacro, Bouton, ChiffreVivant, RouterLink, TranslatePipe],
  templateUrl: './carte-nutrition.html',
  host: { class: 'block' },
})
export class CarteNutrition {
  readonly nutrition = input.required<Chargement<NutritionStats>>();
  readonly reessayer = output<void>();

  protected readonly jour = computed<NutritionPoint | null>(() => {
    const nutrition = this.nutrition();
    if (nutrition.etat !== 'pret') return null;
    const aujourdhui = jourIso(new Date());
    return nutrition.valeur.jours.find((jour) => jour.date === aujourdhui) ?? null;
  });

  protected readonly objectif = computed(() => {
    const nutrition = this.nutrition();
    if (nutrition.etat !== 'pret') return null;
    const connus = nutrition.valeur.jours.map((jour) => jour.targetKcal).filter((kcal) => !!kcal);
    return this.jour()?.targetKcal ?? connus.at(-1) ?? null;
  });

  protected readonly kcal = computed(() => Math.round(this.jour()?.kcal ?? 0));

  protected readonly phrase = computed(() => {
    const objectif = this.objectif();
    if (!this.kcal()) return this.i18n.t('nutrition.rien');
    if (!objectif) return this.i18n.t('nutrition.sansObjectif');
    const reste = Math.round(objectif) - this.kcal();
    const cle = reste >= 0 ? 'nutrition.reste' : 'nutrition.depasse';
    return this.i18n.t(cle, { kcal: this.nombre(Math.abs(reste)) });
  });

  protected readonly macros = computed(() => {
    const jour = this.jour();
    return MACROS_AFFICHEES.map((cle) => ({
      cle,
      valeur: jour ? jour[cle] : 0,
      objectif: jour?.objectif?.[cle] ?? null,
    }));
  });

  constructor(private i18n: I18nService) {}

  protected nombre(valeur: number): string {
    return Math.round(valeur).toLocaleString(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB');
  }
}
