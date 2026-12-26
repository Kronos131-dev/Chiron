import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';

export interface DonneesDuRepere {
  exercice: string;
  repere: string | null;
  retirable: boolean;
}

export type ChoixDuRepere = { type: 'noter'; repere: string | null } | { type: 'retirer' };

@Component({
  selector: 'app-repere-machine',
  imports: [Bouton, Champ, Feuille, Saisie, TranslatePipe],
  templateUrl: './repere-machine.html',
})
export class RepereMachine {
  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesDuRepere,
    private reference: DialogRef<ChoixDuRepere>,
  ) {}

  protected noter(evenement: Event, repere: string): void {
    evenement.preventDefault();
    this.reference.close({ type: 'noter', repere: repere.trim() || null });
  }

  protected retirer(): void {
    this.reference.close({ type: 'retirer' });
  }
}
