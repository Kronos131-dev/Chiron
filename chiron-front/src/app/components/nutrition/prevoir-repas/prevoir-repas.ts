import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  JourSemaine,
  LigneSaisie,
  MOMENTS,
  MomentRepas,
  Recette,
  RepasPrevuSaisi,
} from '../../../shared/nutrition';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Compteur } from '../../ui/compteur/compteur';
import { Feuille } from '../../ui/feuille/feuille';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';

@Component({
  selector: 'app-prevoir-repas',
  imports: [Bouton, Champ, Compteur, Feuille, LignesRepas, RechercheAliment, Saisie, TranslatePipe],
  templateUrl: './prevoir-repas.html',
})
export class PrevoirRepas {
  protected readonly moments = MOMENTS;
  protected readonly moment = signal<MomentRepas>('DEJEUNER');
  protected readonly recettes = signal<Recette[]>([]);
  protected readonly recetteId = signal<number | null>(null);
  protected readonly portions = signal<number | null>(1);
  protected readonly recherche = signal('');
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly complet = computed(
    () => (this.recetteId() !== null && !!this.portions()) || this.lignes().length > 0,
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

  protected choisirLeMoment(moment: string): void {
    this.moment.set(moment as MomentRepas);
  }

  protected choisirLaRecette(id: string): void {
    this.recetteId.set(id ? Number(id) : null);
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.recherche.set('');
  }

  protected enregistrer(): void {
    const quand = { jourSemaine: this.jourSemaine, moment: this.moment() };
    const demandes: RepasPrevuSaisi[] = this.lignes().map(({ aliment, quantite }) => ({
      ...quand,
      alimentId: aliment!.id,
      ...quantite,
    }));
    const recetteId = this.recetteId();
    if (recetteId !== null) demandes.push({ ...quand, recetteId, quantite: this.portions()! });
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
