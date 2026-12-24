import {
  Component,
  DestroyRef,
  computed,
  effect,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCornersOut } from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../../service/translate.pipe';
import { demonstrationDe } from '../../../../shared/gestes';
import { chaleursDeLExercice } from '../../../../shared/statue';
import type { Marges } from '../orbite';
import { SceneAchille } from '../scene/scene';
import type { ExerciceAPhotographier } from '../studio';

const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const FONDU_MS = 300;
const SANS_MARGE: Marges = { haut: 0, bas: 0 };

@Component({
  selector: 'app-estrade-achille',
  imports: [NgIcon, SceneAchille, TranslatePipe],
  providers: [provideIcons({ phosphorCornersOut })],
  templateUrl: './estrade.html',
  host: { class: 'relative block overflow-hidden' },
})
export class EstradeAchille {
  readonly exercices = input.required<ExerciceAPhotographier[]>();
  readonly repetitions = input(3);
  readonly reprise = input(0);
  readonly disques = input<number[] | null>(null);
  readonly marges = input<Marges>(SANS_MARGE);
  readonly rang = output<number | null>();
  readonly agrandir = output<number>();

  protected readonly enPanne = signal(false);
  protected readonly enFondu = signal(false);
  protected readonly courante = computed(() => {
    const demonstrations = this.demonstrations();
    return this.enPanne() ? null : (demonstrations[this.tour() % demonstrations.length] ?? null);
  });
  // WHY: une scène qui tourne sans fin viderait la batterie pendant une séance. Achille montre
  // chaque geste, s'arrête sur la position qui le résume, et ne coûte alors plus rien.
  protected readonly aMontrer = computed(() =>
    this.immobile || (this.tour() && this.tour() >= this.demonstrations().length)
      ? 0
      : this.repetitions(),
  );
  private readonly demonstrations = computed(() =>
    this.exercices().flatMap((exercice, rang) => {
      const demonstration = demonstrationDe(exercice);
      return demonstration
        ? { ...demonstration, rang, chaleurs: chaleursDeLExercice(exercice) }
        : [];
    }),
  );
  private readonly tour = linkedSignal({ source: this.demonstrations, computation: () => 0 });
  private readonly immobile = window.matchMedia?.(ANIMATIONS_REDUITES).matches ?? false;
  private fondu: ReturnType<typeof setTimeout> | undefined;

  constructor(destruction: DestroyRef) {
    effect(() => this.rang.emit(this.courante()?.rang ?? null));
    destruction.onDestroy(() => clearTimeout(this.fondu));
  }

  protected enchainer(): void {
    if (!this.aMontrer() || this.demonstrations().length < 2) return;
    this.enFondu.set(true);
    this.fondu = setTimeout(() => {
      this.tour.update((tour) => tour + 1);
      this.enFondu.set(false);
    }, FONDU_MS);
  }
}
