import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  input,
  signal,
} from '@angular/core';
import { PhotographeService } from '../../../../service/photographe.service';
import type { ExerciceAPhotographier } from '../studio';

const COTE_D_UNE_VIGNETTE = 240;
const AVANCE = '300px';

@Component({
  selector: 'app-photo-achille',
  templateUrl: './photo.html',
  host: { class: 'block' },
})
export class PhotoAchille {
  readonly exercice = input.required<ExerciceAPhotographier | null>();
  readonly cote = input(COTE_D_UNE_VIGNETTE);

  protected readonly source = signal<string | null>(null);
  protected readonly absente = signal(false);
  private readonly aPortee = signal(false);

  constructor(
    photographe: PhotographeService,
    { nativeElement: hote }: ElementRef<HTMLElement>,
    destruction: DestroyRef,
  ) {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return this.aPortee.set(true);
      const guetteur = new IntersectionObserver(
        (entrees) => {
          if (!entrees.at(-1)!.isIntersecting) return;
          this.aPortee.set(true);
          guetteur.disconnect();
        },
        { rootMargin: AVANCE },
      );
      guetteur.observe(hote);
      destruction.onDestroy(() => guetteur.disconnect());
    });
    effect((nettoyer) => {
      const exercice = this.exercice();
      if (!this.aPortee()) return;
      let perimee = false;
      nettoyer(() => (perimee = true));
      this.montrer(null, !exercice);
      if (!exercice) return;
      void photographe.photo(exercice, this.cote()).then((source) => {
        if (!perimee) this.montrer(source, !source);
      });
    });
  }

  private montrer(source: string | null, absente: boolean): void {
    this.source.set(source);
    this.absente.set(absente);
  }
}
