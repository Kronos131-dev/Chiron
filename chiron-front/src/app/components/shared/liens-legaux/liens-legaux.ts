import { Component, computed, input } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';

const PAGES = {
  fr: {
    presentation: 'presentation',
    confidentialite: 'confidentialite',
    conditions: 'conditions',
  },
  en: { presentation: 'about', confidentialite: 'privacy', conditions: 'terms' },
};

@Component({
  selector: 'app-liens-legaux',
  imports: [TranslatePipe],
  templateUrl: './liens-legaux.html',
})
export class LiensLegaux {
  readonly presentation = input(false);

  protected readonly liens = computed(() => {
    const pages = PAGES[this.i18n.lang()];
    return [
      ...(this.presentation()
        ? [{ cle: 'legal.presentation', adresse: `/${pages.presentation}.html` }]
        : []),
      { cle: 'legal.confidentialite', adresse: `/${pages.confidentialite}.html` },
      { cle: 'legal.conditions', adresse: `/${pages.conditions}.html` },
    ];
  });

  constructor(private i18n: I18nService) {}
}
