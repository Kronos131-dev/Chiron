import { Component, computed, input } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { MACROS_AFFICHEES, Macros, TEINTES_DES_MACROS } from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';

@Component({
  selector: 'app-total-macros',
  imports: [TranslatePipe],
  templateUrl: './total-macros.html',
  host: { class: 'block' },
})
export class TotalMacros {
  readonly macros = input.required<Macros>();

  protected readonly lignes = computed(() =>
    MACROS_AFFICHEES.map((cle) => {
      const grammes = this.macros()[cle];
      return {
        cle,
        teinte: TEINTES_DES_MACROS[cle],
        valeur: grammes == null ? '—' : `${nombreLisible(grammes, this.i18n.lang())} g`,
      };
    }),
  );

  constructor(private i18n: I18nService) {}
}
