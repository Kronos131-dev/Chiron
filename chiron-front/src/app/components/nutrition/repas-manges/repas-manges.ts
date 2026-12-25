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
  RepasPrevu,
  cleUnique,
  regrouperParRepas,
} from '../../../shared/nutrition';
import { decalerLeJour } from '../../../util/dates';
import { nombreLisible } from '../../../util/nombre';
import { quantiteLisible } from '../../../util/quantite';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { ListeVivante } from '../../ui/liste-vivante/liste-vivante';
import { CommePrevu } from '../comme-prevu/comme-prevu';
import { EditionConsommation } from '../edition-consommation/edition-consommation';

@Component({
  selector: 'app-repas-manges',
  imports: [Bouton, CommePrevu, Etat, ListeVivante, NgIcon, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCaretDown })],
  templateUrl: './repas-manges.html',
  host: { class: 'block' },
})
export class RepasManges {
  readonly consommations = input.required<Consommation[]>();
  readonly prevus = input.required<RepasPrevu[]>();

  protected readonly copie = signal(false);
  protected readonly repas = computed(() => regrouperParRepas(this.consommations()));
  protected readonly aide = computed(() =>
    this.prevus().length && this.journee.estAujourdhui()
      ? 'repas.planningComptera'
      : 'repas.rienMangeAide',
  );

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

  protected quantite(quantite: Quantite): string {
    return quantiteLisible(quantite, this.i18n);
  }
}
