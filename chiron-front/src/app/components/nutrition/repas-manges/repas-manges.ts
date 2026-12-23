import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretDown } from '@ng-icons/phosphor-icons/regular';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Consommation,
  Journee,
  Quantite,
  RepasMange,
  cleUnique,
  regrouperParRepas,
} from '../../../shared/nutrition';
import { decalerLeJour } from '../../../util/dates';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { ListeVivante } from '../../ui/liste-vivante/liste-vivante';
import { EditionConsommation } from '../edition-consommation/edition-consommation';

@Component({
  selector: 'app-repas-manges',
  imports: [Bouton, Etat, ListeVivante, NgIcon, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCaretDown })],
  templateUrl: './repas-manges.html',
  host: { class: 'block' },
})
export class RepasManges {
  readonly consommations = input.required<Consommation[]>();

  protected readonly copie = signal(false);
  protected readonly repas = computed(() => regrouperParRepas(this.consommations()));

  constructor(
    private journee: JourneeOlympusService,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  protected modifier(consommation: Consommation): void {
    this.dialogue
      .ouvrirFeuille<Journee>(EditionConsommation, { jour: this.journee.jour(), consommation })
      .closed.subscribe((journee) => {
        if (journee) this.journee.afficher(journee);
      });
  }

  protected retirer({ lignes }: RepasMange): void {
    this.journee.retirer(
      this.journee.jour(),
      lignes.map(({ id }) => id),
    );
  }

  protected copierLaVeille(): void {
    const vers = this.journee.jour();
    this.copie.set(true);
    this.journee.enregistrer(
      this.api.copierRepas({ cle: cleUnique(), de: decalerLeJour(vers, -1), vers }),
      () => this.copie.set(false),
    );
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  protected quantite({ quantite, unite }: Quantite): string {
    const nombre = nombreLisible(quantite, this.i18n.lang(), 2);
    return `${nombre}\u00a0${this.i18n.t(`nutrition.unite.${unite}`)}`;
  }
}
