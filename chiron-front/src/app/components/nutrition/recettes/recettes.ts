import { Component, OnInit, signal } from '@angular/core';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Recette } from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { nombreLisible } from '../../../util/nombre';
import { HeaderComponent } from '../../shared/header/header';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { EditionRecette } from '../edition-recette/edition-recette';

@Component({
  selector: 'app-recettes',
  imports: [Bouton, Etat, HeaderComponent, TranslatePipe],
  templateUrl: './recettes.html',
})
export class Recettes implements OnInit {
  protected readonly recettes = signal<Chargement<Recette[]>>(EN_ATTENTE);

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getRecettes(), this.recettes);
  }

  protected ouvrir(recette?: Recette): void {
    this.dialogue.ouvrirFeuille<boolean>(EditionRecette, recette).closed.subscribe((modifiee) => {
      if (modifiee) this.charger();
    });
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  protected ingredients(recette: Recette): string {
    return recette.ingredients.map(({ aliment }) => aliment.nom.split(',')[0]).join(', ');
  }
}
