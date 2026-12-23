import { Component } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowSquareOut,
  phosphorBird,
  phosphorCaretRight,
  phosphorCompass,
  phosphorExport,
  phosphorGearSix,
  phosphorSignOut,
  phosphorUsersThree,
} from '@ng-icons/phosphor-icons/regular';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../service/auth.service';
import { CompteService } from '../../../service/compte.service';
import { DialogueService } from '../../../service/dialogue.service';
import { ouvrirALExterieur } from '../../../service/plateforme';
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
  { chemin: '/agora', cle: 'header.agora', icone: 'phosphorUsersThree' },
  { chemin: '/exports', cle: 'header.exports', icone: 'phosphorExport' },
  { chemin: '/settings', cle: 'header.settings', icone: 'phosphorGearSix' },
];

@Component({
  selector: 'app-menu-compte',
  imports: [Avatar, Feuille, NgIcon, RouterLink, TranslatePipe],
  providers: [
    provideIcons({
      phosphorArrowSquareOut,
      phosphorBird,
      phosphorCaretRight,
      phosphorCompass,
      phosphorExport,
      phosphorGearSix,
      phosphorSignOut,
      phosphorUsersThree,
    }),
  ],
  templateUrl: './menu-compte.html',
})
export class MenuCompte {
  protected readonly liens = LIENS;

  constructor(
    protected readonly compte: CompteService,
    private authService: AuthService,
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

  protected ouvrirNoctua(): void {
    this.fermer();
    const jeton = this.authService.getToken();
    ouvrirALExterieur(
      jeton ? `${environment.glauxUrl}#ctk=${encodeURIComponent(jeton)}` : environment.glauxUrl,
    );
  }

  protected seDeconnecter(): void {
    this.fermer();
    this.compte.seDeconnecter();
  }
}
