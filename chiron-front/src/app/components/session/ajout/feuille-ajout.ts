import { DialogRef } from '@angular/cdk/dialog';
import { Component } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Feuille } from '../../ui/feuille/feuille';
import { ChoixDAjout, MoyensDAjout } from './moyens-d-ajout';

@Component({
  selector: 'app-feuille-ajout',
  imports: [Feuille, MoyensDAjout, TranslatePipe],
  templateUrl: './feuille-ajout.html',
})
export class FeuilleAjout {
  constructor(protected reference: DialogRef<ChoixDAjout>) {}
}
