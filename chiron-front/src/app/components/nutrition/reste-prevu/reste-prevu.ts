import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { RepasAjoute, RepasPrevu, sommeDesMacros } from '../../../shared/nutrition';
import { CleDeDemande } from '../../../util/cle-de-demande';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

export interface ResteAPrendre {
  jour: string;
  prevus: RepasPrevu[];
}

@Component({
  selector: 'app-reste-prevu',
  imports: [Bouton, Feuille, TranslatePipe],
  templateUrl: './reste-prevu.html',
})
export class RestePrevu {
  protected readonly ecartes = signal<RepasPrevu[]>([]);
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly retenus = computed(() =>
    this.reste.prevus.filter((prevu) => !this.ecartes().includes(prevu)),
  );
  protected readonly total = computed(() =>
    this.nombre(sommeDesMacros(this.retenus().map(({ macros }) => macros)).kcal),
  );

  private readonly cles = new CleDeDemande();

  constructor(
    @Inject(DIALOG_DATA) protected readonly reste: ResteAPrendre,
    private api: ChironApi,
    private i18n: I18nService,
    private reference: DialogRef<RepasAjoute>,
  ) {}

  protected basculer(prevu: RepasPrevu): void {
    this.ecartes.update((ecartes) =>
      ecartes.includes(prevu) ? ecartes.filter((autre) => autre !== prevu) : [...ecartes, prevu],
    );
  }

  protected noter(): void {
    const ids = this.retenus().map(({ id }) => id);
    this.envoi.set(true);
    this.echec.set(false);
    this.api
      .noterLesPrevus(this.reste.jour, this.cles.pour(ids), ids)
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (ajoute) => this.reference.close(ajoute),
        error: () => this.echec.set(true),
      });
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }
}
