import { Injectable, computed, signal } from '@angular/core';
import { Chargement, EN_ATTENTE, suivre } from '../util/chargement';
import { indexer, normaliser } from '../util/recherche';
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

  private readonly parNom = computed(
    () =>
      new Map(
        [...this.parId().values()].flatMap((fiche) =>
          [fiche.nomEn, fiche.nomFr].flatMap((nom) =>
            nom ? [[normaliser(nom), fiche] as const] : [],
          ),
        ),
      ),
  );
  private demande = false;

  constructor(private chironApi: ChironApi) {}

  ficheDe(id: number | null | undefined, nom: string | null): ExerciceCatalogue | null {
    return this.parId().get(id ?? 0) ?? this.parNom().get(normaliser(nom ?? '')) ?? null;
  }

  charger(): void {
    if (this.demande && this.exercices().etat !== 'echec') return;
    this.demande = true;
    this.exercices.set(EN_ATTENTE);
    suivre(this.chironApi.getCatalogue(), this.exercices);
  }
}
