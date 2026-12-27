import { Component, booleanAttribute, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorEye, phosphorEyeSlash } from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Requis } from '../requis/requis';

let compteur = 0;

@Component({
  selector: 'app-champ',
  imports: [NgIcon, Requis, TranslatePipe],
  providers: [provideIcons({ phosphorEye, phosphorEyeSlash })],
  templateUrl: './champ.html',
  host: { class: 'block' },
})
export class Champ {
  readonly libelle = input.required<string>();
  readonly aide = input('');
  readonly erreur = input('');
  readonly secret = input(false);
  readonly requis = input(false, { transform: booleanAttribute });

  readonly revele = signal(false);

  readonly idSaisie = `champ-${compteur++}`;
  readonly idMessage = `${this.idSaisie}-message`;

  protected basculer(): void {
    this.revele.update((revele) => !revele);
  }
}
