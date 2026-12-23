import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { CourseTraceDto } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { UniteAllure, formaterAllureSelon, formaterChrono } from '../../../util/allure';
import { construireGrapheAllure } from '../../../util/graphe-allure';
import { couleurDuMetal } from '../../../util/incandescence';
import { projeterTrace } from '../../../util/trace-svg';

const COTE = 320;
const LARGEUR_DU_GRAPHE = 320;
const HAUTEUR_DU_GRAPHE = 96;
const METAL_LE_PLUS_FROID = 0.4;

@Component({
  selector: 'app-bilan-course',
  imports: [DecimalPipe, TranslatePipe],
  templateUrl: './bilan-course.html',
  host: { class: 'block' },
})
export class BilanCourse {
  readonly trace = input.required<CourseTraceDto>();
  readonly unite = input<UniteAllure>('minParKm');

  protected readonly dessin = computed(() => projeterTrace(this.trace().points, COTE));
  protected readonly graphe = computed(() =>
    construireGrapheAllure(this.trace().points, LARGEUR_DU_GRAPHE, HAUTEUR_DU_GRAPHE),
  );
  private readonly allureLaPlusRapide = computed(() =>
    Math.max(0.1, ...this.trace().splits.map(({ allureKmh }) => allureKmh)),
  );

  protected readonly chrono = formaterChrono;

  protected allure(kmh: number): string {
    return formaterAllureSelon(kmh, this.unite());
  }

  protected metal(allureKmh: number): string {
    const { allureMinKmh, allureMaxKmh } = this.dessin();
    const etendue = allureMaxKmh - allureMinKmh;
    const part = etendue > 0 ? (allureKmh - allureMinKmh) / etendue : 0.5;
    const chaleur =
      METAL_LE_PLUS_FROID + (1 - METAL_LE_PLUS_FROID) * Math.min(1, Math.max(0, part));
    return `rgb(${couleurDuMetal(chaleur).join(' ')})`;
  }

  protected part(allureKmh: number): number {
    return (allureKmh / this.allureLaPlusRapide()) * 100;
  }
}
