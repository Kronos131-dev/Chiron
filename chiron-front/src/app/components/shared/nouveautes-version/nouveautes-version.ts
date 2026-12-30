import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { NouveautesManquees } from '../../../shared/nouveautes';
import { Feuille } from '../../ui/feuille/feuille';

@Component({
  selector: 'app-nouveautes-version',
  imports: [Feuille, NgIcon, TranslatePipe],
  templateUrl: './nouveautes-version.html',
})
export class NouveautesVersion {
  constructor(@Inject(DIALOG_DATA) protected readonly nouveautes: NouveautesManquees) {}
}
