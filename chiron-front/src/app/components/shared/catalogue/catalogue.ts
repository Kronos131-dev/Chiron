import {
  Component,
  ElementRef,
  OnInit,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCheck,
  phosphorMagnifyingGlass,
  phosphorMapPin,
  phosphorPlus,
  phosphorSlidersHorizontal,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { phosphorPlayFill } from '@ng-icons/phosphor-icons/fill';
import { CatalogueService } from '../../../service/catalogue.service';
import { ExerciceCatalogue, Salle } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { ExamenService } from '../../../service/examen.service';
import { OrdreMuscles } from '../../../service/ordre-muscles.service';
import { LocalizePipe, TranslatePipe } from '../../../service/translate.pipe';
import {
  AUCUN_FILTRE,
  Filtres,
  basculer,
  estVide,
  filtrer,
  imageDuMuscle,
  nombreDeFiltres,
} from '../../../shared/catalogue';
import { demonstrationDe, mouvementDuJour } from '../../../shared/gestes';
import { EstradeAchille } from '../../ui/achille/estrade/estrade';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { FiltresCatalogue, ReglageFiltres } from '../filtres-catalogue/filtres-catalogue';
import { VignetteExercice } from '../vignette-exercice/vignette-exercice';

const PAR_PALIER = 30;
const AVANCE_DE_CHARGEMENT = '600px';

@Component({
  selector: 'app-catalogue',
  imports: [
    Bouton,
    EstradeAchille,
    Etat,
    LocalizePipe,
    NgIcon,
    NgTemplateOutlet,
    RouterLink,
    TranslatePipe,
    VignetteExercice,
  ],
  providers: [
    provideIcons({
      phosphorCheck,
      phosphorMagnifyingGlass,
      phosphorMapPin,
      phosphorPlayFill,
      phosphorPlus,
      phosphorSlidersHorizontal,
      phosphorX,
    }),
  ],
  templateUrl: './catalogue.html',
  host: { class: 'block' },
})
export class Catalogue implements OnInit {
  readonly selection = input(false, { transform: booleanAttribute });
  readonly choisis = input<number[]>([]);
  readonly salle = input<Salle | null>(null);
  readonly choisir = output<ExerciceCatalogue>();

  protected readonly filtres = signal<Filtres>(AUCUN_FILTRE);
  protected readonly imageDuMuscle = imageDuMuscle;

  protected readonly dansLaSalle = signal(false);
  protected readonly fiches = computed(() => {
    const salle = this.dansLaSalle() ? this.salle() : null;
    if (!salle) return this.catalogue.fiches();
    const faisables = new Set(salle.exercices.map(({ definitionId }) => definitionId));
    return this.catalogue.fiches().filter(({ element }) => faisables.has(element.id));
  });
  protected readonly resultats = computed(() => filtrer(this.fiches(), this.filtres()));
  protected readonly total = computed(() => this.resultats().length);
  protected readonly accueil = computed(() => estVide(this.filtres()) && !this.dansLaSalle());
  protected readonly nombreDeFiltres = computed(() => nombreDeFiltres(this.filtres()));
  protected readonly affiches = computed(() => this.resultats().slice(0, this.limite()));

  protected readonly duJour = computed(() => {
    const exercices = this.catalogue.exercices();
    return exercices.etat === 'pret' ? mouvementDuJour(exercices.valeur, new Date()) : null;
  });

  private readonly limite = linkedSignal({ source: this.resultats, computation: () => PAR_PALIER });
  private readonly fin = viewChild<ElementRef<HTMLElement>>('fin');

  constructor(
    protected readonly catalogue: CatalogueService,
    protected readonly ordre: OrdreMuscles,
    private dialogue: DialogueService,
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

  ngOnInit(): void {
    this.catalogue.charger();
    this.ordre.charger();
  }

  protected ecrire(texte: string): void {
    this.filtres.update((filtres) => ({ ...filtres, texte }));
  }

  protected viser(muscle: string): void {
    this.filtres.update((filtres) => ({ ...filtres, muscles: basculer(filtres.muscles, muscle) }));
  }

  protected toutEffacer(): void {
    this.filtres.set(AUCUN_FILTRE);
    this.dansLaSalle.set(false);
  }

  protected ouvrirFiltres(): void {
    this.dialogue.ouvrirFeuille<unknown, ReglageFiltres>(FiltresCatalogue, {
      filtres: this.filtres,
      total: this.total,
    });
  }

  protected estDemontrable(exercice: ExerciceCatalogue): boolean {
    return !!demonstrationDe(exercice);
  }

  protected examiner(exercice: ExerciceCatalogue): void {
    void this.examen.ouvrir([exercice]);
  }

  protected estChoisi(id: number): boolean {
    return this.choisis().includes(id);
  }
}
