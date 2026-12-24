import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCopy } from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { copierTexte } from '../../../service/presse-papiers';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ActionCoach, MessageDeDiscussion } from '../../../shared/discussion';
import { refermerLeGras } from '../../../util/gras-en-cours';
import { Bouton } from '../../ui/bouton/bouton';
import { CarteAction } from '../carte-action/carte-action';
import { MarkdownPipe } from '../markdown.pipe';

@Component({
  selector: 'app-message',
  imports: [Bouton, CarteAction, MarkdownPipe, NgIcon, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCopy })],
  templateUrl: './message.html',
  host: { class: 'block' },
})
export class Message {
  readonly message = input.required<MessageDeDiscussion>();
  readonly relais = input<string | null>(null);
  readonly annuler = output<ActionCoach>();

  protected readonly texte = computed(() => {
    const { enCours, texte } = this.message();
    return enCours ? refermerLeGras(texte) : texte;
  });

  protected readonly etape = computed(() => {
    const { enCours, outil, texte } = this.message();
    if (!enCours || (texte && !outil)) return null;
    const cle = `outil.${outil}`;
    const libelle = this.i18n.t(cle);
    return outil && libelle !== cle ? libelle : this.i18n.t('chat.thinking');
  });

  constructor(
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  protected async copier(texte: string): Promise<void> {
    try {
      await copierTexte(Promise.resolve(texte));
      this.notifications.succes(this.i18n.t('chat.copie'));
    } catch {
      this.notifications.erreur(this.i18n.t('chat.copieImpossible'));
    }
  }

  protected copierPourUnAssistant(demande: string): Promise<void> {
    return this.copier(this.i18n.t('chat.relaisDemande', { demande }));
  }
}
