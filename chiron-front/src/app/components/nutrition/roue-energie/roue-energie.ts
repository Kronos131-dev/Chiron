import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorFlameFill } from '@ng-icons/phosphor-icons/fill';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { nombreLisible } from '../../../util/nombre';
import { Anneau } from '../../ui/anneau/anneau';
import { ChiffreVivant } from '../../ui/chiffre-vivant/chiffre-vivant';

@Component({
  selector: 'app-roue-energie',
  imports: [Anneau, ChiffreVivant, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorFlameFill })],
  templateUrl: './roue-energie.html',
  host: { class: 'flex flex-wrap items-center justify-center gap-x-5 gap-y-3' },
})
export class RoueEnergie {
  readonly mangees = input.required<number>();
  readonly objectif = input<number | null>(null);
  readonly brulees = input<number | null>(null);
  readonly releveA = input<string | null>(null);
  readonly phrase = input('');

  protected readonly libelle = computed(() => {
    const objectif = this.objectif();
    const mangees = this.i18n.t('nutrition.anneau', {
      kcal: this.mangees(),
      objectif: objectif ?? '?',
    });
    const brulees = this.brulees();
    return brulees
      ? `${mangees}, ${this.i18n.t('nutrition.anneauBrulees', { kcal: brulees })}`
      : mangees;
  });

  protected readonly comparaison = computed(() => {
    const brulees = this.brulees();
    if (!brulees || !this.mangees()) return '';
    const ecart = brulees - this.mangees();
    if (!ecart) return this.i18n.t('nutrition.ecart.nul');
    return this.i18n.t(ecart > 0 ? 'nutrition.ecart.deficit' : 'nutrition.ecart.surplus', {
      kcal: this.nombre(Math.abs(ecart)),
    });
  });

  constructor(private i18n: I18nService) {}

  protected nombre(valeur: number): string {
    return nombreLisible(Math.round(valeur), this.i18n.lang());
  }
}
