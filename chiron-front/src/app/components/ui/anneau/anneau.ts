import { Component, computed, input } from '@angular/core';

const RAYON = 44;
const PERIMETRE = 2 * Math.PI * RAYON;
const MARGE_ATTEINTE = 0.05;

@Component({
  selector: 'app-anneau',
  templateUrl: './anneau.html',
  host: { class: 'relative inline-grid place-items-center' },
})
export class Anneau {
  readonly valeur = input.required<number>();
  readonly objectif = input<number | null>(null);
  readonly libelle = input.required<string>();

  protected readonly rayon = RAYON;
  protected readonly perimetre = PERIMETRE;
  protected readonly part = computed(() => {
    const objectif = this.objectif();
    return objectif ? this.valeur() / objectif : 0;
  });
  protected readonly reste = computed(() => PERIMETRE * (1 - Math.min(1, this.part())));
  protected readonly atteint = computed(() => Math.abs(this.part() - 1) <= MARGE_ATTEINTE);
  protected readonly depasse = computed(() => this.part() > 1 + MARGE_ATTEINTE);
}
