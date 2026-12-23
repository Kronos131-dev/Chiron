import { Component, computed, input } from '@angular/core';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { NavigationService } from '../../../service/navigation.service';
import { imageDuMuscle } from '../../../shared/catalogue';

@Component({
  selector: 'app-vignette-exercice',
  templateUrl: './vignette-exercice.html',
  host: {
    class: 'block overflow-hidden rounded-2xl bg-surface-haute',
    '[attr.data-exercice]': 'exercice().id',
    '[style.view-transition-name]': 'rendue() ? "photo-exercice" : null',
  },
})
export class VignetteExercice {
  readonly exercice = input.required<Pick<ExerciceCatalogue, 'id' | 'photo' | 'musclePrincipal'>>();

  protected readonly source = computed(() => {
    const { id, photo, musclePrincipal } = this.exercice();
    return photo ? this.api.getExerciceImageUrl(id, 0, 240) : imageDuMuscle(musclePrincipal);
  });

  protected readonly rendue = computed(() => this.navigation.ficheQuittee() === this.exercice().id);

  constructor(
    private api: ChironApi,
    private navigation: NavigationService,
  ) {}
}
