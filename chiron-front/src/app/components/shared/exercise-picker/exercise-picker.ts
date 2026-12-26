import { A11yModule } from '@angular/cdk/a11y';
import { Component, computed, effect, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPencilSimple, phosphorX } from '@ng-icons/phosphor-icons/regular';
import {
  ChironApi,
  ExerciceCatalogue,
  ExerciceDefinitionDto,
  Salle,
} from '../../../service/chiron-api';
import { intercepterRetourNatif } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { Bouton } from '../../ui/bouton/bouton';
import { Catalogue } from '../catalogue/catalogue';

@Component({
  selector: 'app-exercise-picker',
  imports: [A11yModule, Bouton, Catalogue, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorPencilSimple, phosphorX })],
  templateUrl: './exercise-picker.html',
  host: { '(document:keydown.escape)': 'fermer()' },
})
export class ExercisePickerComponent {
  readonly open = input.required<boolean>();
  readonly addedExercises = input<ExerciceForm[]>([]);
  readonly remplace = input<string | null>(null);
  readonly salle = input<Salle | null>(null);

  readonly closeRequest = output<void>();
  readonly addFromDefinition = output<ExerciceDefinitionDto>();
  readonly addCustom = output<void>();
  readonly removeAdded = output<ExerciceForm>();

  protected readonly choisis = computed(() =>
    this.addedExercises().flatMap(({ definitionId }) => definitionId ?? []),
  );

  constructor(private api: ChironApi) {
    effect((nettoyer) => {
      if (!this.open()) return;
      nettoyer(
        intercepterRetourNatif(() => {
          this.closeRequest.emit();
          return true;
        }),
      );
    });
  }

  protected fermer(): void {
    if (this.open()) this.closeRequest.emit();
  }

  protected basculer(exercice: ExerciceCatalogue): void {
    const ajoute = this.addedExercises().find(({ definitionId }) => definitionId === exercice.id);
    if (ajoute) this.removeAdded.emit(ajoute);
    else this.addFromDefinition.emit(this.definition(exercice));
  }

  private definition({ photo, ...exercice }: ExerciceCatalogue): ExerciceDefinitionDto {
    return {
      ...exercice,
      imageUrl: photo ? this.api.getExerciceImageUrl(exercice.id, 0) : null,
      imageUrl2: photo ? this.api.getExerciceImageUrl(exercice.id, 1) : null,
      descriptionFr: null,
      descriptionEn: null,
    };
  }
}
