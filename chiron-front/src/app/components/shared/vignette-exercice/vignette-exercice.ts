import { Component, booleanAttribute, computed, input } from '@angular/core';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { NavigationService } from '../../../service/navigation.service';
import { imageDuMuscle } from '../../../shared/catalogue';
import type { ExerciceMontre } from '../../../shared/poses';
import { PhotoAchille } from '../../ui/achille/photo/photo';

@Component({
  selector: 'app-vignette-exercice',
  imports: [PhotoAchille],
  templateUrl: './vignette-exercice.html',
  host: {
    class:
      'block overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#2b3342,var(--color-surface)_78%)]',
    '[attr.data-exercice]': 'decor() ? null : exercice().id',
    '[style.view-transition-name]': 'rendue() ? "photo-exercice" : null',
  },
})
export class VignetteExercice {
  readonly exercice = input.required<
    Pick<ExerciceCatalogue, 'id' | 'photo' | 'musclePrincipal'> & ExerciceMontre
  >();
  readonly decor = input(false, { transform: booleanAttribute });

  protected readonly source = computed(() => {
    const { id, photo, musclePrincipal } = this.exercice();
    return photo ? this.api.getExerciceImageUrl(id, 0, 240) : imageDuMuscle(musclePrincipal);
  });

  protected readonly rendue = computed(
    () => !this.decor() && this.navigation.ficheQuittee() === this.exercice().id,
  );

  constructor(
    private api: ChironApi,
    private navigation: NavigationService,
  ) {}
}
