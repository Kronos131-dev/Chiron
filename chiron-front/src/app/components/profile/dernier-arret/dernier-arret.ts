import { Component, OnInit, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCopy } from '@ng-icons/phosphor-icons/regular';
import { Arret, ArretsService } from '../../../service/arrets.service';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { copierTexte } from '../../../service/presse-papiers';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-dernier-arret',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCopy })],
  templateUrl: './dernier-arret.html',
  host: { class: 'block' },
})
export class DernierArret implements OnInit {
  protected readonly arret = signal<Arret | null>(null);
  protected readonly quand = computed(() =>
    new Date(this.arret()?.moment ?? 0).toLocaleString(this.i18n.lang(), {
      dateStyle: 'long',
      timeStyle: 'short',
    }),
  );

  constructor(
    private arrets: ArretsService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  async ngOnInit(): Promise<void> {
    this.arret.set(await this.arrets.dernier());
  }

  protected async copier({ raison, moment, detail }: Arret): Promise<void> {
    const rapport = [raison, new Date(moment).toISOString(), detail].join('\n');
    try {
      await copierTexte(Promise.resolve(rapport));
      this.notifications.succes(this.i18n.t('chat.copie'));
      this.fermer();
    } catch {
      this.notifications.erreur(this.i18n.t('arret.copieImpossible'));
    }
  }

  protected fermer(): void {
    this.arrets.oublier();
    this.arret.set(null);
  }
}
