import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretLeft, phosphorCaretRight, phosphorX } from '@ng-icons/phosphor-icons/regular';
import { phosphorPauseFill, phosphorPlayFill } from '@ng-icons/phosphor-icons/fill';
import { ExerciceCatalogue } from '../../../../service/chiron-api';
import { StatueAffichee } from '../../../../service/statue-affichee';
import { LocalizePipe, TranslatePipe } from '../../../../service/translate.pipe';
import { demonstrationDe } from '../../../../shared/gestes';
import { chaleursDeLExercice } from '../../../../shared/statue';
import { Bouton } from '../../bouton/bouton';
import type { Compte } from '../geste';
import type { Marges } from '../orbite';
import { SceneAchille } from '../scene/scene';

const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const SANS_MARGE: Marges = { haut: 0, bas: 0 };

export type ExerciceAExaminer = Pick<
  ExerciceCatalogue,
  'id' | 'nomFr' | 'nomEn' | 'musclePrincipal' | 'musclesSecondaires' | 'typeEquipement'
> &
  Parameters<typeof demonstrationDe>[0];

export interface Examen {
  exercices: ExerciceAExaminer[];
  rang: number;
  disques: number[] | null;
  depuisLaFiche: boolean;
}

@Component({
  selector: 'app-examen-achille',
  imports: [Bouton, LocalizePipe, NgIcon, SceneAchille, TranslatePipe],
  providers: [
    provideIcons({
      phosphorCaretLeft,
      phosphorCaretRight,
      phosphorPauseFill,
      phosphorPlayFill,
      phosphorX,
    }),
  ],
  templateUrl: './examen.html',
  host: {
    class:
      'relative block size-full overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#2b3342,var(--color-fond)_75%)] text-encre',
  },
})
export class ExamenAchille {
  protected readonly donnees = inject<Examen>(DIALOG_DATA);
  private readonly affichee = inject(StatueAffichee);
  protected readonly nom = computed(() => `statue.${this.affichee.statue()}`);
  protected readonly rang = signal(this.donnees.rang);
  protected readonly exercice = computed(() => this.donnees.exercices[this.rang()]);
  protected readonly geste = computed(() => demonstrationDe(this.exercice())!);
  protected readonly chaleurs = computed(() => chaleursDeLExercice(this.exercice()));
  protected readonly disques = computed(() =>
    this.rang() === this.donnees.rang ? this.donnees.disques : null,
  );
  protected readonly prete = signal(false);
  protected readonly enPanne = signal(false);
  protected readonly enMouvement = signal(!window.matchMedia?.(ANIMATIONS_REDUITES).matches);
  protected readonly compte = signal<Compte | null>(null);
  protected readonly marges = signal(SANS_MARGE);

  private readonly entete = viewChild.required<ElementRef<HTMLElement>>('entete');
  private readonly pupitre = viewChild.required<ElementRef<HTMLElement>>('pupitre');

  constructor(
    private reference: DialogRef<void>,
    private router: Router,
    destruction: DestroyRef,
  ) {
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const [entete, pupitre] = [this.entete().nativeElement, this.pupitre().nativeElement];
      const mesures = new ResizeObserver(() => {
        const rangeSurLeCote = pupitre.offsetWidth < entete.offsetWidth;
        this.marges.set(
          rangeSurLeCote ? SANS_MARGE : { haut: entete.offsetHeight, bas: pupitre.offsetHeight },
        );
      });
      mesures.observe(entete);
      mesures.observe(pupitre);
      destruction.onDestroy(() => mesures.disconnect());
    });
  }

  protected fermer(): void {
    this.reference.close();
  }

  protected voirLaFiche(): void {
    this.reference.close();
    void this.router.navigate(['/exercice', this.exercice().id]);
  }

  protected passer(pas: number): void {
    const { length } = this.donnees.exercices;
    this.rang.update((rang) => (rang + pas + length) % length);
  }
}
