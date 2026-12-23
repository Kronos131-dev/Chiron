import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCheckCircle,
  phosphorInfo,
  phosphorWarningCircle,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import {
  Notification,
  NotificationService,
  TonNotification,
} from '../../../service/notification.service';
import { TranslatePipe } from '../../../service/translate.pipe';

const ICONES: Record<TonNotification, string> = {
  succes: 'phosphorCheckCircle',
  erreur: 'phosphorWarningCircle',
  info: 'phosphorInfo',
};

@Component({
  selector: 'app-notifications',
  imports: [NgIcon, TranslatePipe],
  providers: [
    provideIcons({ phosphorCheckCircle, phosphorInfo, phosphorWarningCircle, phosphorX }),
  ],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
  protected readonly icones = ICONES;

  constructor(protected readonly service: NotificationService) {}

  protected agir(notification: Notification): void {
    notification.action?.executer();
    this.service.fermer(notification.id);
  }
}
