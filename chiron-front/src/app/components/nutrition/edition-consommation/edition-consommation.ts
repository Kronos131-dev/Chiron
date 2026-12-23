import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Consommation,
  Journee,
  MACROS_AFFICHEES,
  MOMENTS,
  MomentRepas,
  Quantite,
  TEINTES_DES_MACROS,
  macrosPour,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import { SaisieQuantite } from '../saisie-quantite/saisie-quantite';

export interface DonneesEdition {
  jour: string;
  consommation: Consommation;
}

@Component({
  selector: 'app-edition-consommation',
  imports: [Bouton, Feuille, Saisie, SaisieQuantite, TranslatePipe],
  templateUrl: './edition-consommation.html',
})
export class EditionConsommation {
  protected readonly moments = MOMENTS;
  protected readonly quantite = signal<Quantite>({ quantiteG: 0, unite: 'G', quantite: 0 });
  protected readonly moment = signal<MomentRepas>('DEJEUNER');
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly valeurs = computed(() => {
    const macros = macrosPour(this.donnees.consommation.aliment, this.quantite().quantiteG);
    const langue = this.i18n.lang();
    return [
      {
        cle: 'nutrition.energie',
        teinte: 'bg-kcal',
        valeur: `${nombreLisible(macros.kcal, langue)} kcal`,
      },
      ...MACROS_AFFICHEES.map((cle) => {
        const grammes = macros[cle];
        return {
          cle: `nutrition.${cle}`,
          teinte: TEINTES_DES_MACROS[cle],
          valeur: grammes == null ? '—' : `${nombreLisible(grammes, langue, 1)} g`,
        };
      }),
    ];
  });

  constructor(
    @Inject(DIALOG_DATA) protected donnees: DonneesEdition,
    private api: ChironApi,
    private i18n: I18nService,
    private reference: DialogRef<Journee>,
  ) {
    const { moment, quantiteG, unite, quantite } = donnees.consommation;
    this.moment.set(moment);
    this.quantite.set({ quantiteG, unite, quantite });
  }

  protected choisirLeMoment(moment: string): void {
    this.moment.set(moment as MomentRepas);
  }

  protected enregistrer(): void {
    const { id, aliment } = this.donnees.consommation;
    const ligne = { alimentId: aliment.id, ...this.quantite() };
    this.envoyer(this.api.modifierConsommation(id, this.moment(), ligne));
  }

  protected supprimer(): void {
    const { jour, consommation } = this.donnees;
    this.envoyer(this.api.supprimerConsommations(jour, [consommation.id]));
  }

  private envoyer(requete: Observable<Journee>): void {
    this.envoi.set(true);
    this.echec.set(false);
    requete.pipe(finalize(() => this.envoi.set(false))).subscribe({
      next: (journee) => this.reference.close(journee),
      error: () => this.echec.set(true),
    });
  }
}
