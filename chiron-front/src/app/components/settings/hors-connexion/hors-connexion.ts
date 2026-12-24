import { Component, OnInit, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCircleDashed, phosphorCloudCheck } from '@ng-icons/phosphor-icons/regular';
import { phosphorCheckCircleFill } from '@ng-icons/phosphor-icons/fill';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { ProvisionsService } from '../../../service/provisions.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-hors-connexion',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCheckCircleFill, phosphorCircleDashed, phosphorCloudCheck })],
  templateUrl: './hors-connexion.html',
})
export class HorsConnexion implements OnInit {
  protected readonly reserve = computed(() => {
    const { seances, fiches } = this.provisions.carnet();
    const seancesCle = seances > 1 ? 'plusieurs' : 'une';
    return [
      {
        nom: 'horsConnexion.modele',
        garde: this.provisions.modele() ? this.i18n.t('horsConnexion.modele.garde') : null,
      },
      {
        nom: 'horsConnexion.seances',
        garde: seances ? this.i18n.t(`horsConnexion.seances.${seancesCle}`, { n: seances }) : null,
      },
      {
        nom: 'horsConnexion.fiches',
        garde: fiches
          ? this.i18n.t('horsConnexion.fiches.nombre', { n: this.nombre(fiches) })
          : null,
      },
    ];
  });

  constructor(
    protected readonly provisions: ProvisionsService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    void this.provisions.inventorier();
  }

  private nombre(valeur: number): string {
    return new Intl.NumberFormat(this.i18n.lang()).format(valeur);
  }

  protected async garder(): Promise<void> {
    if (await this.provisions.completer({ toutDeSuite: true })) {
      this.notifications.succes(this.i18n.t('horsConnexion.fait'));
    } else {
      this.notifications.erreur(this.i18n.t('horsConnexion.echec'));
    }
  }
}
