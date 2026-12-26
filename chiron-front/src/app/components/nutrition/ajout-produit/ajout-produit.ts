import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  Quantite,
  RepasAjoute,
  macrosPour,
  momentPour,
  quantiteHabituelle,
} from '../../../shared/nutrition';
import { CleDeDemande } from '../../../util/cle-de-demande';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { TotalMacros } from '../../ui/total-macros/total-macros';
import { SaisieQuantite } from '../saisie-quantite/saisie-quantite';

export interface ProduitScanne {
  jour: string;
  aliment: Aliment;
}

@Component({
  selector: 'app-ajout-produit',
  imports: [Bouton, Feuille, SaisieQuantite, TotalMacros, TranslatePipe],
  templateUrl: './ajout-produit.html',
})
export class AjoutProduit {
  protected readonly quantite = signal<Quantite>({ quantiteG: 0, unite: 'G', quantite: 0 });
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly macros = computed(() =>
    macrosPour(this.produit.aliment, this.quantite().quantiteG),
  );
  protected readonly kcal = computed(() => nombreLisible(this.macros().kcal, this.i18n.lang()));

  private readonly moment = momentPour(new Date());
  private readonly cles = new CleDeDemande();

  constructor(
    @Inject(DIALOG_DATA) protected readonly produit: ProduitScanne,
    private api: ChironApi,
    private i18n: I18nService,
    private reference: DialogRef<RepasAjoute>,
  ) {
    this.quantite.set(quantiteHabituelle(produit.aliment));
  }

  protected ajouter(): void {
    const ligne = { alimentId: this.produit.aliment.id, ...this.quantite() };
    this.envoi.set(true);
    this.echec.set(false);
    this.api
      .ajouterRepas({
        cle: this.cles.pour(ligne),
        jour: this.produit.jour,
        moment: this.moment,
        lignes: [ligne],
      })
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (ajoute) => this.reference.close(ajoute),
        error: () => this.echec.set(true),
      });
  }
}
