import { Component, OnInit, booleanAttribute, input } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowLeft,
  phosphorCloudSlash,
  phosphorInfo,
} from '@ng-icons/phosphor-icons/regular';
import { CompteService } from '../../../service/compte.service';
import { DialogueService } from '../../../service/dialogue.service';
import { NavigationService } from '../../../service/navigation.service';
import { NotificationService } from '../../../service/notification.service';
import { ReseauService } from '../../../service/reseau.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Avatar } from '../../ui/avatar/avatar';
import { Bouton } from '../../ui/bouton/bouton';
import { Guide } from '../guide/guide';
import { MenuCompte } from '../menu-compte/menu-compte';
import { Sections } from '../sections/sections';

@Component({
  selector: 'app-header',
  imports: [Avatar, Bouton, NgIcon, Sections, TranslatePipe],
  providers: [provideIcons({ phosphorArrowLeft, phosphorCloudSlash, phosphorInfo })],
  templateUrl: './header.html',
})
export class HeaderComponent implements OnInit {
  readonly title = input('Chiron');
  readonly showBack = input(false, { transform: booleanAttribute });
  readonly backRoute = input<string | null>(null);
  readonly showInfo = input(false);

  constructor(
    protected readonly compte: CompteService,
    protected readonly navigation: NavigationService,
    protected readonly reseau: ReseauService,
    private notifications: NotificationService,
    private i18n: I18nService,
    private router: Router,
    private dialogue: DialogueService,
  ) {}

  ngOnInit(): void {
    this.compte.charger();
  }

  protected revenir(): void {
    const route = this.backRoute();
    if (route) this.router.navigateByUrl(route);
    else this.navigation.revenir();
  }

  protected ouvrirCompte(): void {
    this.dialogue.ouvrirFeuille(MenuCompte);
  }

  protected expliquerLeReseau(): void {
    this.notifications.info(this.i18n.t('reseau.aide'));
  }

  protected ouvrirGuide(): void {
    this.dialogue.ouvrirFeuille(Guide);
  }
}
