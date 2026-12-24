import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorArrowUUpLeft, phosphorCheckCircle } from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ActionCoach } from '../../../shared/discussion';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-carte-action',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorArrowUUpLeft, phosphorCheckCircle })],
  templateUrl: './carte-action.html',
  host: { class: 'block' },
})
export class CarteAction {
  readonly action = input.required<ActionCoach>();
  readonly annuler = output<void>();
}
