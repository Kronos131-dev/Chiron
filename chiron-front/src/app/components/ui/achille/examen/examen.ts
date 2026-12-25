import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowsClockwise,
  phosphorBezierCurve,
  phosphorCaretLeft,
  phosphorCaretRight,
  phosphorGauge,
  phosphorPause,
  phosphorPlay,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import {
  ChironApi,
  ExerciceCatalogue,
  ExerciceDefinitionDto,
} from '../../../../service/chiron-api';
import { I18nService } from '../../../../service/i18n.service';
import { LocalizePipe, TranslatePipe } from '../../../../service/translate.pipe';
import { consigneParTemps, etapesDeLExecution } from '../../../../shared/consignes';
import { demonstrationDe } from '../../../../shared/gestes';
import { chaleursDeLExercice } from '../../../../shared/statue';
import { Bouton } from '../../bouton/bouton';
import type { Marges, Vue } from '../orbite';
import { Demonstration, SceneAchille } from '../scene/scene';

const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const POINTEUR_FIN = '(pointer: fine)';
const VUES: Vue[] = ['conseillee', 'face', 'profil', 'dos', 'dessus'];
const TEMPS_LISIBLES = 5;
const CLE_ASTUCE = 'chiron_achille_apprivoise';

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
      phosphorArrowsClockwise,
      phosphorBezierCurve,
      phosphorCaretLeft,
      phosphorCaretRight,
      phosphorGauge,
      phosphorPause,
      phosphorPlay,
      phosphorX,
    }),
  ],
  templateUrl: './examen.html',
  host: { class: 'relative block size-full overflow-hidden bg-fond text-encre' },
})
export class ExamenAchille {
  protected readonly vues = VUES;
  protected readonly donnees = inject<Examen>(DIALOG_DATA);
  protected readonly rang = signal(this.donnees.rang);
  protected readonly exercice = computed(() => this.donnees.exercices[this.rang()]);
  protected readonly geste = computed(() => demonstrationDe(this.exercice())!);
  protected readonly chaleurs = computed(() => chaleursDeLExercice(this.exercice()));
  protected readonly disques = computed(() =>
    this.rang() === this.donnees.rang ? this.donnees.disques : null,
  );
  protected readonly demonstration = signal<Demonstration | null>(null);
  protected readonly prete = signal(false);
  protected readonly enPanne = signal(false);
  protected readonly etape = linkedSignal({ source: this.exercice, computation: () => 0 });
  protected readonly avancement = signal(0);
  protected readonly enMouvement = signal(!window.matchMedia?.(ANIMATIONS_REDUITES).matches);
  protected readonly ralenti = signal(false);
  protected readonly trajectoire = signal(false);
  protected readonly enTour = linkedSignal({ source: this.exercice, computation: () => false });
  protected readonly vue = linkedSignal<ExerciceAExaminer, Vue | null>({
    source: this.exercice,
    computation: () => 'conseillee',
  });
  protected readonly marges = signal<Marges>({ haut: 0, bas: 0 });
  protected readonly astuce = signal(!localStorage.getItem(CLE_ASTUCE));
  protected readonly cleDeLAstuce = window.matchMedia?.(POINTEUR_FIN).matches
    ? 'achille.astuce.souris'
    : 'achille.astuce.doigts';
  protected readonly temps = computed(() => {
    const etapes = this.demonstration()?.etapes ?? [];
    return etapes.length > 1 ? etapes : [];
  });
  protected readonly tempsLisibles = computed(() => this.temps().length <= TEMPS_LISIBLES);
  protected readonly effort = computed(
    () => this.demonstration()?.etapes[this.etape()]?.effort ?? null,
  );
  protected readonly consignes = computed(() => {
    const fiche = this.fiche();
    return fiche?.id === this.exercice().id
      ? etapesDeLExecution(this.i18n.pick(fiche.descriptionFr, fiche.descriptionEn))
      : [];
  });
  protected readonly rangs = computed(() =>
    consigneParTemps(
      this.fiche()?.descriptionFr ?? '',
      (this.demonstration()?.etapes ?? []).map(({ effort }) => effort),
    ),
  );
  protected readonly consigneDuTemps = computed(() => this.rangs()[this.etape()] ?? null);

  private readonly fiche = signal<Pick<
    ExerciceDefinitionDto,
    'id' | 'descriptionFr' | 'descriptionEn'
  > | null>(null);
  private readonly scene = viewChild<SceneAchille>('scene');
  private readonly entete = viewChild.required<ElementRef<HTMLElement>>('entete');
  private readonly pupitre = viewChild.required<ElementRef<HTMLElement>>('pupitre');
  private reprendre = false;

  constructor(
    private reference: DialogRef<void>,
    private router: Router,
    private i18n: I18nService,
    api: ChironApi,
    destruction: DestroyRef,
  ) {
    effect((nettoyer) => {
      const lecture = api
        .getExerciceById(this.exercice().id)
        .subscribe({ next: (fiche) => this.fiche.set(fiche), error: () => this.fiche.set(null) });
      nettoyer(() => lecture.unsubscribe());
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const [entete, pupitre] = [this.entete().nativeElement, this.pupitre().nativeElement];
      const mesures = new ResizeObserver(() =>
        this.marges.set({ haut: entete.offsetHeight, bas: pupitre.offsetHeight }),
      );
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

  protected regarder(vue: Vue): void {
    this.scene()?.regarderDepuis(vue);
    this.vue.set(vue);
    this.enTour.set(false);
  }

  protected basculerLeTour(): void {
    this.enTour.update((enTour) => !enTour);
    this.scene()?.faireLeTour(this.enTour());
    this.vue.set(null);
  }

  protected apprivoiser(): void {
    this.vue.set(null);
    this.enTour.set(false);
    if (!this.astuce()) return;
    this.astuce.set(false);
    try {
      localStorage.setItem(CLE_ASTUCE, '1');
    } catch {
      return;
    }
  }

  protected reprendreA(etape: number): void {
    this.scene()?.reprendreA(etape);
    this.etape.set(etape);
    this.enMouvement.set(true);
  }

  protected saisirLeTemps(): void {
    this.reprendre = this.enMouvement();
    this.enMouvement.set(false);
  }

  protected defiler(evenement: Event): void {
    this.enMouvement.set(false);
    this.scene()?.allerA((evenement.target as HTMLInputElement).valueAsNumber);
  }

  protected lacherLeTemps(): void {
    if (this.reprendre) this.enMouvement.set(true);
    this.reprendre = false;
  }

  protected partParcourue({ debut, fin }: { debut: number; fin: number }): number {
    return Math.max(0, Math.min(100, (100 * (this.avancement() - debut)) / (fin - debut)));
  }
}
