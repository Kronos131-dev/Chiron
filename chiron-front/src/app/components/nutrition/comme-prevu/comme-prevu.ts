import { Component, computed, input, signal } from '@angular/core';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { RepasAjoute, RepasPrevu, cleUnique, sommeDesMacros } from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { ResteAPrendre, RestePrevu } from '../reste-prevu/reste-prevu';

@Component({
  selector: 'app-comme-prevu',
  imports: [Bouton, TranslatePipe],
  templateUrl: './comme-prevu.html',
  host: { class: 'block' },
})
export class CommePrevu {
  readonly prevus = input.required<RepasPrevu[]>();
  readonly entamee = input(false);

  protected readonly envoi = signal(false);
  protected readonly total = computed(() =>
    nombreLisible(sommeDesMacros(this.prevus().map(({ macros }) => macros)).kcal, this.i18n.lang()),
  );

  constructor(
    private journee: JourneeOlympusService,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  protected noter(): void {
    if (this.entamee()) this.choisirLeReste();
    else this.toutNoter();
  }

  private toutNoter(): void {
    const ids = this.prevus().map(({ id }) => id);
    this.envoi.set(true);
    this.journee.enregistrer(this.api.noterLesPrevus(this.journee.jour(), cleUnique(), ids), () =>
      this.envoi.set(false),
    );
  }

  // WHY: une journée entamée a pu voir un repas remplacer un autre, et rien ne dit lequel. Tout
  // ajouter d'office compterait le déjeuner prévu en plus du restaurant.
  private choisirLeReste(): void {
    const reste: ResteAPrendre = { jour: this.journee.jour(), prevus: this.prevus() };
    this.dialogue.ouvrirFeuille<RepasAjoute>(RestePrevu, reste).closed.subscribe((ajoute) => {
      if (ajoute) this.journee.annoncer(ajoute);
    });
  }
}
