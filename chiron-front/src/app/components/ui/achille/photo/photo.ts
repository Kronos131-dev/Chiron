import { Component, computed, inject, input, signal } from '@angular/core';
import { StatueAffichee } from '../../../../service/statue-affichee';
import { ExerciceMontre, imageDeLaPose } from '../../../../shared/poses';

@Component({
  selector: 'app-photo-achille',
  templateUrl: './photo.html',
  host: { class: 'block' },
})
export class PhotoAchille {
  readonly exercice = input.required<ExerciceMontre | null>();

  private readonly affichee = inject(StatueAffichee);
  protected readonly manquante = signal<string | null>(null);
  protected readonly source = computed(() => {
    const exercice = this.exercice();
    const image = exercice && imageDeLaPose(exercice, this.affichee.statue());
    return image === this.manquante() ? null : image;
  });
}
