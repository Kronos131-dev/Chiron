import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal, viewChild } from '@angular/core';
import { finalize, switchMap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  LigneSaisie,
  RepasAjoute,
  cleUnique,
  macrosDeLaLigne,
  momentPour,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { TotalMacros } from '../../ui/total-macros/total-macros';
import { SaisieAliments } from '../saisie-aliments/saisie-aliments';

export interface DonneesAjoutRepas {
  jour: string;
  photo?: string;
}

@Component({
  selector: 'app-ajout-repas',
  imports: [Bouton, Feuille, SaisieAliments, TotalMacros, TranslatePipe],
  templateUrl: './ajout-repas.html',
})
export class AjoutRepas {
  protected readonly moment = momentPour(new Date());
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly macros = computed(() => sommeDesMacros(this.lignes().map(macrosDeLaLigne)));
  protected readonly total = computed(() => nombreLisible(this.macros().kcal, this.i18n.lang()));

  private readonly saisie = viewChild.required(SaisieAliments);
  private readonly cle = cleUnique();

  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesAjoutRepas,
    private api: ChironApi,
    private i18n: I18nService,
    private reference: DialogRef<RepasAjoute>,
  ) {}

  protected enregistrer(): void {
    if (this.envoi()) return;
    this.envoi.set(true);
    this.echec.set(false);
    this.saisie()
      .lignesEnregistrables()
      .pipe(
        switchMap((lignes) =>
          this.api.ajouterRepas({
            cle: this.cle,
            jour: this.donnees.jour,
            moment: this.moment,
            lignes,
          }),
        ),
        finalize(() => this.envoi.set(false)),
      )
      .subscribe({
        next: (repas) => this.reference.close(repas),
        error: () => this.echec.set(true),
      });
  }
}
