import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCheck, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { phosphorPlayFill } from '@ng-icons/phosphor-icons/fill';
import { ExerciceCatalogue } from '../../../../service/chiron-api';
import { ExamenService } from '../../../../service/examen.service';
import { PratiquesService } from '../../../../service/pratiques.service';
import { LocalizePipe, TranslatePipe } from '../../../../service/translate.pipe';
import { demonstrationDe } from '../../../../shared/gestes';
import { Ligne } from '../../../../shared/rangement';
import { VignetteExercice } from '../../vignette-exercice/vignette-exercice';

const PAR_PALIER = 30;
const AVANCE_DE_CHARGEMENT = '600px';

@Component({
  selector: 'app-lignes-exercices',
  imports: [LocalizePipe, NgIcon, NgTemplateOutlet, RouterLink, TranslatePipe, VignetteExercice],
  providers: [provideIcons({ phosphorCheck, phosphorPlayFill, phosphorPlus })],
  templateUrl: './lignes-exercices.html',
  host: { class: 'block' },
})
export class LignesExercices {
  readonly lignes = input.required<Ligne[]>();
  readonly selection = input(false, { transform: booleanAttribute });
  readonly choisis = input<number[]>([]);
  readonly choisir = output<ExerciceCatalogue>();

  protected readonly affichees = computed(() => this.lignes().slice(0, this.limite()));

  private readonly limite = linkedSignal({ source: this.lignes, computation: () => PAR_PALIER });
  private readonly fin = viewChild<ElementRef<HTMLElement>>('fin');

  constructor(
    protected readonly pratiques: PratiquesService,
    private examen: ExamenService,
  ) {
    afterRenderEffect((nettoyer) => {
      const fin = this.fin()?.nativeElement;
      if (!fin || typeof IntersectionObserver === 'undefined') return;
      const guetteur = new IntersectionObserver(
        (entrees) => {
          if (entrees.at(-1)!.isIntersecting) this.limite.update((limite) => limite + PAR_PALIER);
        },
        { rootMargin: AVANCE_DE_CHARGEMENT },
      );
      guetteur.observe(fin);
      nettoyer(() => guetteur.disconnect());
    });
  }

  protected estDemontrable(exercice: ExerciceCatalogue): boolean {
    return !!demonstrationDe(exercice);
  }

  protected examiner(exercice: ExerciceCatalogue): void {
    void this.examen.ouvrir([exercice]);
  }

  protected estChoisi({ id }: ExerciceCatalogue): boolean {
    return this.choisis().includes(id);
  }
}
