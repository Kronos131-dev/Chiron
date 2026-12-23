import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  JourSemaine,
  LigneSaisie,
  Recette,
  RepasPrevuSaisi,
  momentPour,
} from '../../../shared/nutrition';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';

@Component({
  selector: 'app-prevoir-repas',
  imports: [Bouton, Champ, Feuille, LignesRepas, RechercheAliment, Saisie, TranslatePipe],
  templateUrl: './prevoir-repas.html',
})
export class PrevoirRepas {
  protected readonly recettes = signal<Recette[]>([]);
  protected readonly recetteId = signal<number | null>(null);
  protected readonly recherche = signal('');
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly complet = computed(
    () => this.recetteId() !== null || this.lignes().length > 0,
  );

  constructor(
    @Inject(DIALOG_DATA) private jourSemaine: JourSemaine,
    private api: ChironApi,
    private reference: DialogRef<boolean>,
  ) {
    this.api.getRecettes().subscribe({
      next: (recettes) => this.recettes.set(recettes),
      error: () => undefined,
    });
  }

  protected choisirLaRecette(id: string): void {
    this.recetteId.set(id ? Number(id) : null);
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.recherche.set('');
  }

  protected enregistrer(): void {
    const quand = { jourSemaine: this.jourSemaine, moment: momentPour(new Date()) };
    const demandes: RepasPrevuSaisi[] = this.lignes().map(({ aliment, quantite }) => ({
      ...quand,
      alimentId: aliment!.id,
      ...quantite,
    }));
    const recetteId = this.recetteId();
    if (recetteId !== null) demandes.push({ ...quand, recetteId, quantite: 1 });
    this.envoi.set(true);
    this.echec.set(false);
    forkJoin(demandes.map((demande) => this.api.prevoirRepas(demande)))
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: () => this.reference.close(true),
        error: () => this.echec.set(true),
      });
  }
}
