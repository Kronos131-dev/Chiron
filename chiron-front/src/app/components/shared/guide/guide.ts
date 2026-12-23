import { Component, computed } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { GUIDE_EN, GUIDE_FR } from '../../../shared/app-presentation';
import { Feuille } from '../../ui/feuille/feuille';

@Component({
  selector: 'app-guide',
  imports: [Feuille, TranslatePipe],
  templateUrl: './guide.html',
})
export class Guide {
  protected readonly guide = computed(() => (this.i18n.lang() === 'en' ? GUIDE_EN : GUIDE_FR));

  constructor(private i18n: I18nService) {}
}
