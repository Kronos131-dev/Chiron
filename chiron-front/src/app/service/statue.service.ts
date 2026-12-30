import { Injectable, effect, untracked } from '@angular/core';
import { Statue } from '../shared/statue';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { I18nService } from './i18n.service';
import { NavigationService } from './navigation.service';
import { NotificationService } from './notification.service';
import { StatueAffichee } from './statue-affichee';

@Injectable({ providedIn: 'root' })
export class StatueService {
  private athlete: string | null = null;
  private choix = 0;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private affichee: StatueAffichee,
    private notifications: NotificationService,
    private i18n: I18nService,
    navigation: NavigationService,
  ) {
    effect(() => {
      navigation.url();
      untracked(() => this.suivreLAthlete());
    });
  }

  charger(): void {
    const choix = this.choix;
    this.api.getStatue().subscribe({
      next: (statue) => {
        if (choix === this.choix) this.affichee.montrer(statue);
      },
      error: () => {
        this.athlete = null;
      },
    });
  }

  choisir(statue: Statue): void {
    const precedente = this.affichee.statue();
    if (statue === precedente) return;
    const choix = ++this.choix;
    this.affichee.montrer(statue);
    this.api.updateStatue(statue).subscribe({
      error: () => {
        if (choix !== this.choix) return;
        this.affichee.montrer(precedente);
        this.notifications.erreur(this.i18n.t('settings.statue.echec'));
      },
    });
  }

  private suivreLAthlete(): void {
    const athlete = this.auth.isLoggedIn() ? this.auth.getUsername() : null;
    if (athlete === this.athlete) return;
    this.athlete = athlete;
    if (athlete) this.charger();
  }
}
