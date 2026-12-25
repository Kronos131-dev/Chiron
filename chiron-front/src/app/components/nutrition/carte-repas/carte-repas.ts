import { Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPencilSimple } from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { nombreLisible } from '../../../util/nombre';

@Component({
  selector: 'app-carte-repas',
  imports: [NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorPencilSimple })],
  templateUrl: './carte-repas.html',
  host: { class: 'relative block h-full' },
})
export class CarteRepas {
  readonly nom = input.required<string>();
  readonly kcal = input.required<number>();
  readonly libelle = input.required<string>();
  readonly fois = input(0);
  readonly modifiable = input(true);
  readonly occupe = input(false);
  readonly mange = output<void>();
  readonly modifier = output<void>();

  protected readonly calories = computed(() => nombreLisible(this.kcal(), this.i18n.lang()));

  constructor(private i18n: I18nService) {}
}
