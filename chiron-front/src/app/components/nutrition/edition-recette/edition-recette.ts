import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, Optional, computed, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  LigneSaisie,
  Recette,
  ligneDepuisAliment,
  macrosDeLaLigne,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Compteur } from '../../ui/compteur/compteur';
import { Feuille } from '../../ui/feuille/feuille';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';

@Component({
  selector: 'app-edition-recette',
  imports: [Bouton, Champ, Compteur, Feuille, LignesRepas, RechercheAliment, Saisie, TranslatePipe],
  templateUrl: './edition-recette.html',
})
export class EditionRecette {
  protected readonly nom = signal('');
  protected readonly portions = signal<number | null>(1);
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly recherche = signal('');
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly complete = computed(
    () => !!this.nom().trim() && !!this.portions() && this.lignes().length > 0,
  );
  protected readonly parPortion = computed(() => {
    const total = sommeDesMacros(this.lignes().map(macrosDeLaLigne)).kcal;
    return nombreLisible(total / (this.portions() || 1), this.i18n.lang());
  });

  constructor(
    @Optional() @Inject(DIALOG_DATA) protected recette: Recette | null,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private reference: DialogRef<boolean>,
  ) {
    if (!recette) return;
    this.nom.set(recette.nom);
    this.portions.set(recette.portions);
    this.lignes.set(
      recette.ingredients.map(({ aliment, quantiteG, unite, quantite }) =>
        ligneDepuisAliment(aliment, { quantiteG, unite, quantite }),
      ),
    );
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.recherche.set('');
  }

  protected enregistrer(): void {
    this.envoyer(
      this.api.enregistrerRecette(
        {
          nom: this.nom().trim(),
          portions: this.portions()!,
          ingredients: this.lignes().map(({ aliment, quantite }) => ({
            alimentId: aliment!.id,
            ...quantite,
          })),
        },
        this.recette?.id,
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
