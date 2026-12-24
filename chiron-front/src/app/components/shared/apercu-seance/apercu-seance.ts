import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, input, signal } from '@angular/core';
import { CatalogueService } from '../../../service/catalogue.service';
import { ApercuExercice, ExerciceCatalogue } from '../../../service/chiron-api';
import { ExamenService } from '../../../service/examen.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { dosageDe } from '../../../shared/apercu';
import { demonstrationDe } from '../../../shared/gestes';
import { EstradeAchille } from '../../ui/achille/estrade/estrade';
import { VignetteExercice } from '../vignette-exercice/vignette-exercice';

interface Ligne {
  nom: string;
  dosage: string;
  charge: string;
  fiche: ExerciceCatalogue | null;
  demontrable: boolean;
}

@Component({
  selector: 'app-apercu-seance',
  imports: [EstradeAchille, NgTemplateOutlet, TranslatePipe, VignetteExercice],
  templateUrl: './apercu-seance.html',
  host: { class: 'block' },
})
export class ApercuSeance implements OnInit {
  readonly exercices = input.required<ApercuExercice[]>();

  protected readonly lignes = computed<Ligne[]>(() =>
    this.exercices().map((exercice) => {
      const fiche = this.catalogue.ficheDe(exercice.exerciceDefinitionId, exercice.nom);
      return {
        nom: exercice.nom || this.i18n.t('today.exerciceSansNom'),
        dosage: dosageDe(exercice, this.i18n),
        charge: exercice.poidsMax > 0 ? this.decimal(exercice.poidsMax) : '',
        fiche,
        demontrable: !!fiche && !!demonstrationDe(fiche),
      };
    }),
  );
  protected readonly demontrables = computed(() =>
    this.lignes().filter(({ demontrable }) => demontrable),
  );
  protected readonly fiches = computed(() => this.demontrables().map(({ fiche }) => fiche!));
  protected readonly rang = signal<number | null>(null);
  protected readonly enScene = computed(() => this.demontrables()[this.rang() ?? -1] ?? null);

  constructor(
    protected readonly catalogue: CatalogueService,
    private examen: ExamenService,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    this.catalogue.charger();
  }

  protected examiner(rang: number): void {
    void this.examen.ouvrir(this.fiches(), { rang });
  }

  protected examinerLaLigne(ligne: Ligne): void {
    this.examiner(this.demontrables().indexOf(ligne));
  }

  private decimal(valeur: number): string {
    return valeur.toLocaleString(this.i18n.lang(), { maximumFractionDigits: 2 });
  }
}
