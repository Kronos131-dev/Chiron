import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, Signal, WritableSignal, computed } from '@angular/core';
import { OrdreMuscles } from '../../../service/ordre-muscles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { AUCUN_FILTRE, Filtres, MATERIELS, MOUVEMENTS, NIVEAUX } from '../../../shared/catalogue';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { Options } from '../../ui/options/options';

export interface ReglageFiltres {
  filtres: WritableSignal<Filtres>;
  total: Signal<number>;
}

@Component({
  selector: 'app-filtres-catalogue',
  imports: [Bouton, Feuille, Options, TranslatePipe],
  templateUrl: './filtres-catalogue.html',
})
export class FiltresCatalogue {
  protected readonly muscles = computed(() =>
    this.ordre.groupes().map((valeur) => ({ valeur, cle: `muscle.${valeur}` })),
  );
  protected readonly materiels = MATERIELS.map((valeur) => ({ valeur, cle: `equip.${valeur}` }));
  protected readonly mouvements = MOUVEMENTS.map((valeur) => ({
    valeur,
    cle: `mouvement.${valeur}`,
  }));
  protected readonly niveaux = NIVEAUX.map((valeur) => ({ valeur, cle: `diff.${valeur}` }));

  constructor(
    @Inject(DIALOG_DATA) protected readonly reglage: ReglageFiltres,
    private reference: DialogRef<unknown>,
    private ordre: OrdreMuscles,
  ) {}

  protected regler(changement: Partial<Filtres>): void {
    this.reglage.filtres.update((filtres) => ({ ...filtres, ...changement }));
  }

  protected effacer(): void {
    this.reglage.filtres.update(({ texte }) => ({ ...AUCUN_FILTRE, texte }));
  }

  protected voir(): void {
    this.reference.close();
  }
}
