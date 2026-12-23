import { Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../bouton/bouton';
import { Feuille } from '../feuille/feuille';

export interface DemandeConfirmation {
  titre: string;
  message?: string;
  action: string;
  danger?: boolean;
}

@Component({
  selector: 'app-confirmation',
  imports: [Bouton, Feuille, TranslatePipe],
  templateUrl: './confirmation.html',
})
export class Confirmation {
  constructor(
    @Inject(DIALOG_DATA) protected readonly demande: DemandeConfirmation,
    private reference: DialogRef<boolean>,
  ) {}

  protected repondre(accord: boolean): void {
    this.reference.close(accord);
  }
}
