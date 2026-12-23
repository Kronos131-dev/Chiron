import { DialogRef } from '@angular/cdk/dialog';
import { Component, signal } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

export interface ChoixDeconnexion {
  effacer: boolean;
}

@Component({
  selector: 'app-deconnexion-sante',
  imports: [Bouton, Feuille, TranslatePipe],
  templateUrl: './deconnexion-sante.html',
})
export class DeconnexionSante {
  protected readonly effacer = signal(false);

  constructor(private reference: DialogRef<ChoixDeconnexion>) {}

  protected annuler(): void {
    this.reference.close();
  }

  protected deconnecter(): void {
    this.reference.close({ effacer: this.effacer() });
  }
}
