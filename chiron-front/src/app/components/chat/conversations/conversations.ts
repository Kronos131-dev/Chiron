import { DialogRef } from '@angular/cdk/dialog';
import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorTrash } from '@ng-icons/phosphor-icons/regular';
import { ConversationSummary } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { DiscussionService } from '../../../service/discussion.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ilYA } from '../../../util/dates';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

@Component({
  selector: 'app-conversations',
  imports: [Bouton, Feuille, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorTrash })],
  templateUrl: './conversations.html',
})
export class Conversations {
  constructor(
    protected readonly discussion: DiscussionService,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private reference: DialogRef<void>,
  ) {}

  protected ouvrir({ id }: ConversationSummary): void {
    this.discussion.reprendre(id);
    this.reference.close();
  }

  protected quand({ updatedAt }: ConversationSummary): string {
    return ilYA(updatedAt, new Date(), this.i18n.lang());
  }

  protected async supprimer({ id }: ConversationSummary): Promise<void> {
    const confirme = await this.dialogue.confirmer({
      titre: this.i18n.t('chat.supprimerTitre'),
      message: this.i18n.t('chat.supprimerMessage'),
      action: this.i18n.t('common.delete'),
      danger: true,
    });
    if (confirme) this.discussion.supprimer(id);
  }
}
