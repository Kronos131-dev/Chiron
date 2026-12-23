import { Component, booleanAttribute, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-etat',
  imports: [NgIcon],
  templateUrl: './etat.html',
  host: { class: 'block' },
})
export class Etat {
  readonly icone = input('');
  readonly titre = input.required<string>();
  readonly message = input('');
  readonly alerte = input(false, { transform: booleanAttribute });
}
