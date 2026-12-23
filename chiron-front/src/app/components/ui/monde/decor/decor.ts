import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { mondeDuNiveau } from '../../../../shared/mondes';
import { animerLesParticules } from './particules';

@Component({
  selector: 'app-decor',
  templateUrl: './decor.html',
  styleUrl: './decor.css',
  host: { 'aria-hidden': 'true' },
})
export class Decor {
  readonly niveau = input.required<number>();

  protected readonly monde = computed(() => mondeDuNiveau(this.niveau()));
  protected readonly dossier = computed(() => `/images/mondes/${this.monde().niveau}`);
  protected readonly pret = linkedSignal({ source: this.dossier, computation: () => false });
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('particules');

  constructor() {
    afterRenderEffect((nettoyer) =>
      nettoyer(animerLesParticules(this.toile().nativeElement, this.monde().atmosphere)),
    );
  }
}
