import { Component } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCaretRight,
  phosphorChartLineUp,
  phosphorCompass,
  phosphorExport,
  phosphorGearSix,
  phosphorSignOut,
} from '@ng-icons/phosphor-icons/regular';
import { CompteService } from '../../../service/compte.service';
import { DialogueService } from '../../../service/dialogue.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Avatar } from '../../ui/avatar/avatar';
import { Feuille } from '../../ui/feuille/feuille';
import { Guide } from '../guide/guide';

interface LienDuCompte {
  chemin: string;
  cle: string;
  icone: string;
}

const LIENS: LienDuCompte[] = [
  { chemin: '/statistics', cle: 'nav.progres', icone: 'phosphorChartLineUp' },
  { chemin: '/exports', cle: 'header.exports', icone: 'phosphorExport' },
  { chemin: '/settings', cle: 'header.settings', icone: 'phosphorGearSix' },
];

@Component({
  selector: 'app-menu-compte',
  imports: [Avatar, Feuille, NgIcon, RouterLink, TranslatePipe],
  providers: [
    provideIcons({
      phosphorCaretRight,
      phosphorChartLineUp,
      phosphorCompass,
      phosphorExport,
      phosphorGearSix,
      phosphorSignOut,
    }),
  ],
  templateUrl: './menu-compte.html',
})
export class MenuCompte {
  protected readonly liens = LIENS;

  constructor(
    protected readonly compte: CompteService,
    private dialogue: DialogueService,
    private reference: DialogRef<void>,
  ) {}

  protected fermer(): void {
    this.reference.close();
  }

  protected ouvrirGuide(): void {
    this.fermer();
    this.dialogue.ouvrirFeuille(Guide);
  }

  protected seDeconnecter(): void {
    this.fermer();
    this.compte.seDeconnecter();
  }
}
