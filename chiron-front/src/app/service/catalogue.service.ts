import { Injectable, computed, signal } from '@angular/core';
import { Chargement, EN_ATTENTE, suivre } from '../util/chargement';
import { indexer } from '../util/recherche';
import { ChironApi, ExerciceCatalogue } from './chiron-api';

@Injectable({ providedIn: 'root' })
export class CatalogueService {
  readonly exercices = signal<Chargement<ExerciceCatalogue[]>>(EN_ATTENTE);
  readonly fiches = computed(() => {
    const exercices = this.exercices();
    if (exercices.etat !== 'pret') return [];
    return exercices.valeur.map((exercice) =>
      indexer(
        exercice,
        [exercice.nomFr, exercice.nomEn].filter((nom) => nom !== null),
        exercice.alias,
      ),
    );
  });

  readonly parId = computed(() => {
    const exercices = this.exercices();
    return new Map(
      exercices.etat === 'pret' ? exercices.valeur.map((fiche) => [fiche.id, fiche]) : [],
    );
  });

  private demande = false;

  constructor(private chironApi: ChironApi) {}

  charger(): void {
    if (this.demande && this.exercices().etat !== 'echec') return;
    this.demande = true;
    this.exercices.set(EN_ATTENTE);
    suivre(this.chironApi.getCatalogue(), this.exercices);
  }
}
