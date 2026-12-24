import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowDown,
  phosphorArrowUp,
  phosphorPencilSimple,
  phosphorTrash,
} from '@ng-icons/phosphor-icons/regular';
import { PropositionSeance } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ApercuSeance } from '../../shared/apercu-seance/apercu-seance';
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
  imports: [ApercuSeance, Bouton, Feuille, NgIcon, TranslatePipe],
  providers: [
    provideIcons({ phosphorArrowDown, phosphorArrowUp, phosphorPencilSimple, phosphorTrash }),
  ],
  templateUrl: './fiche-programme.html',
})
export class FicheProgramme {
  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesFicheProgramme,
    private reference: DialogRef<ActionSurProgramme>,
  ) {}

  protected choisir(action: ActionSurProgramme): void {
    this.reference.close(action);
  }
}
