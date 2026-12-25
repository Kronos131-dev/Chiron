import { Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPlayFill } from '@ng-icons/phosphor-icons/fill';
import { TranslatePipe } from '../../../../service/translate.pipe';
import { demonstrationDe } from '../../../../shared/gestes';
import { PhotoAchille } from '../photo/photo';
import type { ExerciceAPhotographier } from '../studio';

@Component({
  selector: 'app-estrade-achille',
  imports: [NgIcon, PhotoAchille, TranslatePipe],
  providers: [provideIcons({ phosphorPlayFill })],
  templateUrl: './estrade.html',
  host: { class: 'relative block overflow-hidden' },
})
export class EstradeAchille {
  readonly exercice = input.required<ExerciceAPhotographier | null>();
  readonly agrandir = output<void>();

  protected readonly demontrable = computed(() => {
    const exercice = this.exercice();
    return exercice && demonstrationDe(exercice) ? exercice : null;
  });
}
