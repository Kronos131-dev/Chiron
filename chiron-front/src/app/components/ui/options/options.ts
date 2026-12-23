import { Component, booleanAttribute, input, model } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';

export interface OptionAChoisir {
  valeur: string;
  cle: string;
  aide?: string;
}

let compteur = 0;

@Component({
  selector: 'app-options',
  imports: [TranslatePipe],
  templateUrl: './options.html',
  host: { class: 'block' },
})
export class Options<T extends string = string> {
  readonly libelle = input.required<string>();
  readonly aide = input('');
  readonly options = input.required<OptionAChoisir[]>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disposition = input<'grille' | 'puces'>('grille');
  readonly choix = model.required<T[]>();

  protected readonly groupe = `options-${compteur++}`;

  protected estChoisie(valeur: string): boolean {
    return this.choix().includes(valeur as T);
  }

  protected basculer(valeur: string): void {
    const option = valeur as T;
    if (!this.multiple()) this.choix.set([option]);
    else if (this.estChoisie(option)) this.choix.update((c) => c.filter((v) => v !== option));
    else this.choix.update((c) => [...c, option]);
  }
}
