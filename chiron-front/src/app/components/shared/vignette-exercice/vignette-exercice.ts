import { Component, computed, input } from '@angular/core';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { NavigationService } from '../../../service/navigation.service';
import { imageDuMuscle } from '../../../shared/catalogue';
import { PhotoAchille } from '../../ui/achille/photo/photo';
import type { ExerciceAPhotographier } from '../../ui/achille/studio';

@Component({
  selector: 'app-vignette-exercice',
  imports: [PhotoAchille],
  templateUrl: './vignette-exercice.html',
  host: {
    class:
      'block overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#2b3342,var(--color-surface)_78%)]',
    '[attr.data-exercice]': 'exercice().id',
    '[style.view-transition-name]': 'rendue() ? "photo-exercice" : null',
  },
})
export class VignetteExercice {
  readonly exercice = input.required<
    Pick<ExerciceCatalogue, 'id' | 'photo' | 'musclePrincipal'> & ExerciceAPhotographier
  >();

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
