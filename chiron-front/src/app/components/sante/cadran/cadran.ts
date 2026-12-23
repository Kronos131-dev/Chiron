import { Component, computed, input } from '@angular/core';

const RAYON = 44;
const PERIMETRE = 2 * Math.PI * RAYON;

@Component({
  selector: 'app-cadran',
  templateUrl: './cadran.html',
  host: { class: 'relative grid aspect-square place-items-center' },
})
export class Cadran {
  readonly part = input.required<number | null>();
  readonly teinte = input.required<string>();

  protected readonly rayon = RAYON;
  protected readonly perimetre = PERIMETRE;
  protected readonly reste = computed(
    () => PERIMETRE * (1 - Math.min(1, Math.max(0, this.part() ?? 0))),
  );
}
