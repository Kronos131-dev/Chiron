import { Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorBarbell,
  phosphorChartLineUp,
  phosphorChatCircleText,
  phosphorForkKnife,
  phosphorHouse,
} from '@ng-icons/phosphor-icons/regular';
import {
  phosphorBarbellFill,
  phosphorChartLineUpFill,
  phosphorChatCircleTextFill,
  phosphorForkKnifeFill,
  phosphorHouseFill,
} from '@ng-icons/phosphor-icons/fill';
import { CompteService } from '../../../service/compte.service';
import { DialogueService } from '../../../service/dialogue.service';
import { NavigationService } from '../../../service/navigation.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ONGLETS_NAV } from '../../../shared/navigation';
import { Avatar } from '../../ui/avatar/avatar';
import { MenuCompte } from '../menu-compte/menu-compte';

@Component({
  selector: 'app-navigation',
  imports: [Avatar, NgIcon, RouterLink, RouterLinkActive, TranslatePipe],
  providers: [
    provideIcons({
      phosphorBarbell,
      phosphorBarbellFill,
      phosphorChartLineUp,
      phosphorChartLineUpFill,
      phosphorChatCircleText,
      phosphorChatCircleTextFill,
      phosphorForkKnife,
      phosphorForkKnifeFill,
      phosphorHouse,
      phosphorHouseFill,
    }),
  ],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css',
})
export class Navigation implements OnInit {
  protected readonly onglets = ONGLETS_NAV;

  constructor(
    protected readonly navigation: NavigationService,
    protected readonly compte: CompteService,
    private dialogue: DialogueService,
  ) {}

  ngOnInit(): void {
    this.compte.charger();
  }

  protected ouvrirCompte(): void {
    this.dialogue.ouvrirFeuille(MenuCompte);
  }
}
