import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, Optional, computed, signal, viewChild } from '@angular/core';
import { Observable, finalize, switchMap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  LigneSaisie,
  Recette,
  ligneDepuisAliment,
  macrosDeLaLigne,
  momentPour,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import { SaisieAliments } from '../saisie-aliments/saisie-aliments';

// WHY: les anciennes recettes pouvaient compter plusieurs portions, et l'API en demande toujours le
// nombre. Un repas vaut désormais exactement ce qu'il contient : ses quantités sont ramenées à une.
const UN_REPAS = 1;

@Component({
  selector: 'app-edition-recette',
  imports: [Bouton, Champ, Feuille, Saisie, SaisieAliments, TranslatePipe],
  templateUrl: './edition-recette.html',
})
export class EditionRecette {
  protected readonly moment = momentPour(new Date());
  protected readonly nom = signal('');
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly complete = computed(() => !!this.nom().trim() && this.lignes().length > 0);
  protected readonly total = computed(() =>
    nombreLisible(sommeDesMacros(this.lignes().map(macrosDeLaLigne)).kcal, this.i18n.lang()),
  );
  private readonly saisie = viewChild.required(SaisieAliments);

  constructor(
    @Optional() @Inject(DIALOG_DATA) protected recette: Recette | null,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private reference: DialogRef<boolean>,
  ) {
    if (!recette) return;
    this.nom.set(recette.nom);
    this.lignes.set(
      recette.ingredients.map(({ aliment, quantiteG, unite, quantite }) =>
        ligneDepuisAliment(aliment, {
          quantiteG: quantiteG / recette.portions,
          unite,
          quantite: quantite / recette.portions,
        }),
      ),
    );
  }

  protected enregistrer(): void {
    this.envoyer(
      this.saisie()
        .lignesEnregistrables()
        .pipe(
          switchMap((ingredients) =>
            this.api.enregistrerRecette(
              { nom: this.nom().trim(), portions: UN_REPAS, ingredients },
              this.recette?.id,
            ),
          ),
        ),
    );
  }

  protected async supprimer(): Promise<void> {
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('recettes.supprimerTitre', { nom: this.recette!.nom }),
      message: this.i18n.t('recettes.supprimerMessage'),
      action: this.i18n.t('nutrition.supprimer'),
      danger: true,
    });
    if (accord) this.envoyer(this.api.supprimerRecette(this.recette!.id));
  }

  private envoyer(requete: Observable<unknown>): void {
    this.envoi.set(true);
    this.echec.set(false);
    requete.pipe(finalize(() => this.envoi.set(false))).subscribe({
      next: () => this.reference.close(true),
      error: () => this.echec.set(true),
    });
  }
}
