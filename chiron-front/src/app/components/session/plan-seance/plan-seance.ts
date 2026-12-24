import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCheck,
  phosphorDotsSixVertical,
  phosphorPlus,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { ExerciceCatalogue } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { estFini, seriesFaites, suitLePrecedent } from '../../../shared/seance-active';
import { VignetteExercice } from '../../shared/vignette-exercice/vignette-exercice';
import { Bouton } from '../../ui/bouton/bouton';
import type { SeanceEnCours } from '../seance-en-cours';

@Component({
  selector: 'app-plan-seance',
  imports: [Bouton, CdkDrag, CdkDragHandle, CdkDropList, NgIcon, TranslatePipe, VignetteExercice],
  providers: [provideIcons({ phosphorCheck, phosphorDotsSixVertical, phosphorPlus })],
  templateUrl: './plan-seance.html',
  host: { class: 'block' },
})
export class PlanSeance {
  readonly seance = input.required<SeanceEnCours>();
  readonly choisir = output<ExerciceForm['id']>();
  readonly ajouter = output<void>();

  protected readonly estFini = estFini;
  protected readonly seriesFaites = seriesFaites;

  constructor(private catalogue: CatalogueService) {}

  protected deposer({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    if (previousIndex !== currentIndex) this.seance().deplacer(previousIndex, currentIndex);
  }

  protected fiche({ definitionId }: ExerciceForm): ExerciceCatalogue | null {
    return this.catalogue.parId().get(definitionId ?? 0) ?? null;
  }

  protected suitLePrecedent(rang: number): boolean {
    return suitLePrecedent(this.seance().exercices(), rang);
  }
}
