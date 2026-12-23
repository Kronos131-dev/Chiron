import { Component, OnInit, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPlus, phosphorTrash } from '@ng-icons/phosphor-icons/regular';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  JOURS_SEMAINE,
  JourSemaine,
  MOMENTS,
  RepasPrevu,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { nombreLisible } from '../../../util/nombre';
import { HeaderComponent } from '../../shared/header/header';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { PrevoirRepas } from '../prevoir-repas/prevoir-repas';

const PREMIER_LUNDI = Date.UTC(2024, 0, 1, 12);
const MS_PAR_JOUR = 86_400_000;

@Component({
  selector: 'app-semaine-type',
  imports: [Bouton, Etat, HeaderComponent, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorPlus, phosphorTrash })],
  templateUrl: './semaine.html',
})
export class SemaineType implements OnInit {
  protected readonly repas = signal<Chargement<RepasPrevu[]>>(EN_ATTENTE);
  protected readonly jours = computed(() => {
    const repas = this.repas();
    if (repas.etat !== 'pret') return [];
    const format = new Intl.DateTimeFormat(this.i18n.lang(), { weekday: 'long', timeZone: 'UTC' });
    return JOURS_SEMAINE.map((jour, rang) => {
      const prevus = repas.valeur
        .filter(({ jourSemaine }) => jourSemaine === jour)
        .sort((a, b) => MOMENTS.indexOf(a.moment) - MOMENTS.indexOf(b.moment));
      return {
        jour,
        nom: format.format(new Date(PREMIER_LUNDI + rang * MS_PAR_JOUR)),
        prevus,
        kcal: nombreLisible(
          sommeDesMacros(prevus.map(({ macros }) => macros)).kcal,
          this.i18n.lang(),
        ),
      };
    });
  });

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getSemaineType(), this.repas);
  }

  protected prevoir(jour: JourSemaine): void {
    this.dialogue.ouvrirFeuille<boolean>(PrevoirRepas, jour).closed.subscribe((ajoute) => {
      if (ajoute) this.charger();
    });
  }

  protected retirer({ id }: RepasPrevu): void {
    this.api.supprimerRepasPrevu(id).subscribe({
      next: () => this.charger(),
      error: () => this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible')),
    });
  }
}
