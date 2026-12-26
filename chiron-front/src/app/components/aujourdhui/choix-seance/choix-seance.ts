import { Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCaretRight,
  phosphorMicrophone,
  phosphorPlus,
  phosphorTrash,
} from '@ng-icons/phosphor-icons/regular';
import { PropositionSeance } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ilYA } from '../../../util/dates';
import { Feuille } from '../../ui/feuille/feuille';

export type ChoixDeSeance =
  | { type: 'programme'; id: string }
  | { type: 'retirer'; seance: PropositionSeance }
  | { type: 'coach' }
  | { type: 'nouveau' };

export interface SeancesAuChoix {
  preparees: PropositionSeance[];
  programmes: PropositionSeance[];
}

@Component({
  selector: 'app-choix-seance',
  imports: [Feuille, NgIcon, TranslatePipe],
  providers: [
    provideIcons({ phosphorCaretRight, phosphorMicrophone, phosphorPlus, phosphorTrash }),
  ],
  templateUrl: './choix-seance.html',
})
export class ChoixSeance {
  constructor(
    @Inject(DIALOG_DATA) protected readonly auChoix: SeancesAuChoix,
    private reference: DialogRef<ChoixDeSeance>,
    private i18n: I18nService,
  ) {}

  protected choisir(choix: ChoixDeSeance): void {
    this.reference.close(choix);
  }

  protected choisirProgramme(proposition: PropositionSeance): void {
    this.choisir({ type: 'programme', id: String(proposition.id) });
  }

  protected resumePreparee({ exercices }: PropositionSeance): string {
    const nombre = this.i18n.pluriel('today.exercices', exercices.length);
    return this.i18n.t('preparee.resume', { exercices: nombre });
  }

  protected resume(proposition: PropositionSeance): string {
    const exercices = this.i18n.pluriel('today.exercices', proposition.exercices.length);
    const date = proposition.derniereFois
      ? ilYA(proposition.derniereFois, new Date(), this.i18n.lang())
      : this.i18n.t('today.jamaisFaite');
    return `${exercices}, ${date}`;
  }
}
