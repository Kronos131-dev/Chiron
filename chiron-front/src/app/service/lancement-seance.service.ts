import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { getIsoWeekNumber } from '../util/local-date-time';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { DialogueService } from './dialogue.service';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class LancementSeanceService {
  constructor(
    private router: Router,
    private chironApi: ChironApi,
    private authService: AuthService,
    private seanceEnCours: ActiveSessionService,
    private dialogue: DialogueService,
    private notifications: NotificationService,
    private i18n: I18nService,
  ) {}

  async commencer(id: string): Promise<void> {
    if (this.seanceEnCours.hasActiveSession() && !this.seanceEnCours.isActiveFor(id)) {
      const remplacer = await this.dialogue.confirmer({
        titre: this.i18n.t('seance.remplacer.titre'),
        message: this.i18n.t('seance.remplacer.message', { titre: this.seanceEnCours.titre() }),
        action: this.i18n.t('seance.remplacer.action'),
        danger: true,
      });
      if (!remplacer) return;
      this.seanceEnCours.clear();
    }
    this.router.navigate(['/session', id]);
  }

  reprendre(): void {
    const id = this.seanceEnCours.routineId();
    if (id) this.router.navigate(['/session', id]);
  }

  async abandonner(): Promise<void> {
    const abandon = await this.dialogue.confirmer({
      titre: this.i18n.t('seance.abandonner.titre'),
      message: this.i18n.t('seance.abandonner.message'),
      action: this.i18n.t('seance.abandonner.action'),
      danger: true,
    });
    if (abandon) this.seanceEnCours.clear();
  }

  commencerAvecLeCoach(): void {
    const nom = this.authService.getUsername();
    if (!nom) return;

    const seance = {
      id: null,
      titre: this.i18n.t('session.interactiveTitle'),
      weekNumber: getIsoWeekNumber(new Date()),
      historique: true,
      endTime: null,
      exercices: [],
    };

    this.chironApi.sauvegarderProgramme(nom, seance).subscribe({
      next: (reponse) => {
        const id = typeof reponse === 'string' ? reponse.match(/ID:\s*(\d+)/)?.[1] : undefined;
        if (id) this.router.navigate(['/session', id], { queryParams: { interactive: 'true' } });
      },
      error: () => this.notifications.erreur(this.i18n.t('session.saveError')),
    });
  }
}
