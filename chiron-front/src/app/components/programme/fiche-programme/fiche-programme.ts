import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowDown,
  phosphorArrowUp,
  phosphorPencilSimple,
  phosphorTrash,
} from '@ng-icons/phosphor-icons/regular';
import { ApercuExercice, PropositionSeance } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { dosageDe } from '../../../shared/apercu';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

export type ActionSurProgramme = 'commencer' | 'modifier' | 'supprimer' | 'monter' | 'descendre';

export interface DonneesFicheProgramme {
  programme: PropositionSeance;
  premier: boolean;
  dernier: boolean;
}

@Component({
  selector: 'app-fiche-programme',
  imports: [Bouton, Feuille, NgIcon, TranslatePipe],
  providers: [
    provideIcons({ phosphorArrowDown, phosphorArrowUp, phosphorPencilSimple, phosphorTrash }),
  ],
  templateUrl: './fiche-programme.html',
})
export class FicheProgramme {
  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesFicheProgramme,
    private reference: DialogRef<ActionSurProgramme>,
    private i18n: I18nService,
  ) {}

  protected choisir(action: ActionSurProgramme): void {
    this.reference.close(action);
  }

  protected dosage(exercice: ApercuExercice): string {
    return dosageDe(exercice, this.i18n);
  }

  protected charge({ poidsMax }: ApercuExercice): string {
    return poidsMax > 0
      ? poidsMax.toLocaleString(this.i18n.lang(), { maximumFractionDigits: 2 })
      : '';
  }
}
