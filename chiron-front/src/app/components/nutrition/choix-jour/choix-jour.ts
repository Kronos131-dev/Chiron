import { Component, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretLeft, phosphorCaretRight } from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { JOURS_PAR_SEMAINE, JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { decalerLeJour } from '../../../util/dates';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-choix-jour',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCaretLeft, phosphorCaretRight })],
  templateUrl: './choix-jour.html',
  host: { class: 'block' },
})
export class ChoixJour {
  protected readonly titre = computed(() => {
    if (this.journee.estAujourdhui()) return this.i18n.t('nav.aujourdhui');
    return this.format({ weekday: 'long', day: 'numeric', month: 'long' }).format(
      this.date(this.journee.jour()),
    );
  });

  protected readonly semaine = computed(() => {
    const lettre = this.format({ weekday: 'narrow' });
    const complet = this.format({ weekday: 'long', day: 'numeric', month: 'long' });
    return Array.from({ length: JOURS_PAR_SEMAINE }, (_, rang) => {
      const jour = decalerLeJour(this.journee.lundi(), rang);
      const bilan = this.journee.bilans().find((candidat) => candidat.jour === jour);
      const kcal = Math.round(bilan?.total?.kcal ?? 0);
      const objectif = bilan?.objectif?.kcal ?? 0;
      return {
        jour,
        lettre: lettre.format(this.date(jour)),
        numero: Number(jour.slice(8)),
        futur: jour > this.journee.aujourdhui(),
        part: objectif ? Math.min(1, kcal / objectif) : kcal ? 1 : 0,
        description: `${complet.format(this.date(jour))}, ${nombreLisible(kcal, this.i18n.lang())} kcal`,
      };
    });
  });

  constructor(
    protected readonly journee: JourneeOlympusService,
    private i18n: I18nService,
  ) {}

  private date(jour: string): Date {
    return new Date(`${jour}T12:00:00`);
  }

  private format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB', options);
  }
}
