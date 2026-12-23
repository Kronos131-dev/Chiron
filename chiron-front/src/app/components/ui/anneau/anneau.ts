import { Component, computed, input } from '@angular/core';

const CENTRE = 50;
const RAYON = 43.5;
const LARGEUR_SEULE = 7;
const LARGEUR_SUPERPOSEE = 13;
const TOUR = 100;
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
  readonly brulees = input<number | null>(null);

  protected readonly centre = CENTRE;
  protected readonly rayon = RAYON;
  protected readonly tour = TOUR;
  protected readonly largeur = computed(() =>
    this.brulees() ? LARGEUR_SUPERPOSEE : LARGEUR_SEULE,
  );
  protected readonly bordDuRepere = computed(() => CENTRE - RAYON - this.largeur() / 2);

  // WHY: les deux arcs partagent le même anneau et la même échelle. Le tour complet vaut la plus
  // grande des trois valeurs, sinon deux arcs déjà pleins ne se compareraient plus.
  private readonly echelle = computed(() => {
    const objectif = this.objectif() ?? 0;
    const brulees = this.brulees();
    return brulees ? Math.max(objectif, brulees, this.valeur()) : objectif;
  });
  private readonly partDeLObjectif = computed(() => {
    const objectif = this.objectif();
    return objectif ? this.valeur() / objectif : null;
  });

  protected readonly resteMangees = computed(() => this.reste(this.valeur()));
  protected readonly resteBrulees = computed(() => this.reste(this.brulees() ?? 0));
  protected readonly angleObjectif = computed(() => {
    const objectif = this.objectif();
    return objectif && this.echelle() > objectif ? (objectif / this.echelle()) * 360 : null;
  });
  protected readonly atteint = computed(() => {
    const part = this.partDeLObjectif();
    return part !== null && Math.abs(part - 1) <= MARGE_ATTEINTE;
  });
  protected readonly depasse = computed(() => (this.partDeLObjectif() ?? 0) > 1 + MARGE_ATTEINTE);

  private reste(kcal: number): number {
    const echelle = this.echelle();
    return echelle ? TOUR * (1 - Math.min(1, kcal / echelle)) : TOUR;
  }
}
