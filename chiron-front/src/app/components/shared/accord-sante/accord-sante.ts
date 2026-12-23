import { DialogRef } from '@angular/cdk/dialog';
import { Component } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { LiensLegaux } from '../liens-legaux/liens-legaux';

@Component({
  selector: 'app-accord-sante',
  imports: [Bouton, Feuille, LiensLegaux, TranslatePipe],
  templateUrl: './accord-sante.html',
})
export class AccordSante {
  protected readonly points = ['lit', 'sert', 'coach', 'ecrit', 'jamais'];

  constructor(private reference: DialogRef<boolean>) {}

  protected repondre(accord: boolean): void {
    this.reference.close(accord);
  }
}
