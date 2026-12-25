import { Component, computed, input, signal } from '@angular/core';
import { ExerciceMontre, imageDeLaPose } from '../../../../shared/poses';

@Component({
  selector: 'app-photo-achille',
  templateUrl: './photo.html',
  host: { class: 'block' },
})
export class PhotoAchille {
  readonly exercice = input.required<ExerciceMontre | null>();

  protected readonly manquante = signal<string | null>(null);
  protected readonly source = computed(() => {
    const exercice = this.exercice();
    const image = exercice && imageDeLaPose(exercice);
    return image === this.manquante() ? null : image;
  });
}
