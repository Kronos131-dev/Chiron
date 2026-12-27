import { Component, booleanAttribute, computed, input, model } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Requis } from '../requis/requis';

export interface OptionSegment {
  valeur: string;
  cle: string;
  icone?: string;
}

let compteur = 0;

@Component({
  selector: 'app-segments',
  imports: [NgIcon, Requis, TranslatePipe],
  templateUrl: './segments.html',
  host: { class: 'block' },
})
export class Segments<T extends string = string> {
  readonly libelle = input.required<string>();
  readonly options = input.required<OptionSegment[]>();
  readonly requis = input(false, { transform: booleanAttribute });
  readonly valeur = model.required<T | null>();

  protected readonly rang = computed(() =>
    this.options().findIndex(({ valeur }) => valeur === this.valeur()),
  );
  protected readonly groupe = `segments-${compteur++}`;

  protected choisir(valeur: string): void {
    this.valeur.set(valeur as T);
  }
}
