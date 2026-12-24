import { Component, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowLeft,
  phosphorBarbell,
  phosphorCalendarBlank,
  phosphorChartDonut,
  phosphorChartLineUp,
  phosphorChatCircleText,
  phosphorForkKnife,
  phosphorHeartbeat,
  phosphorHouse,
  phosphorTarget,
} from '@ng-icons/phosphor-icons/regular';
import {
  phosphorBarbellFill,
  phosphorCalendarBlankFill,
  phosphorChartDonutFill,
  phosphorChartLineUpFill,
  phosphorChatCircleTextFill,
  phosphorForkKnifeFill,
  phosphorHeartbeatFill,
  phosphorHouseFill,
  phosphorTargetFill,
} from '@ng-icons/phosphor-icons/fill';
import { CompteService } from '../../../service/compte.service';
import { DialogueService } from '../../../service/dialogue.service';
import { NavigationService } from '../../../service/navigation.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Avatar } from '../../ui/avatar/avatar';
import { MenuCompte } from '../menu-compte/menu-compte';

@Component({
  selector: 'app-navigation',
  imports: [Avatar, NgIcon, RouterLink, RouterLinkActive, TranslatePipe],
  providers: [
    provideIcons({
      phosphorArrowLeft,
      phosphorCalendarBlank,
      phosphorCalendarBlankFill,
      phosphorChartDonut,
      phosphorChartDonutFill,
      phosphorTarget,
      phosphorTargetFill,
      phosphorBarbell,
      phosphorBarbellFill,
      phosphorChartLineUp,
      phosphorChartLineUpFill,
      phosphorChatCircleText,
      phosphorChatCircleTextFill,
      phosphorForkKnife,
      phosphorForkKnifeFill,
      phosphorHeartbeat,
      phosphorHeartbeatFill,
      phosphorHouse,
      phosphorHouseFill,
    }),
  ],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css',
})
export class Navigation implements OnInit {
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
