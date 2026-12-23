import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ActiveSessionService, SEANCE_LIBRE } from './active-session.service';
import { DialogueService } from './dialogue.service';
import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class LancementSeanceService {
  constructor(
    private router: Router,
    private seanceEnCours: ActiveSessionService,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  async commencer(id: string): Promise<void> {
    if (await this.peutCommencer(id)) this.router.navigate(['/session', id]);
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

  async commencerAvecLeCoach(): Promise<void> {
    if (await this.peutCommencer(SEANCE_LIBRE)) {
      this.router.navigate(['/session', SEANCE_LIBRE], { queryParams: { interactive: 'true' } });
    }
  }

  private async peutCommencer(id: string): Promise<boolean> {
    if (!this.seanceEnCours.hasActiveSession() || this.seanceEnCours.isActiveFor(id)) return true;
    const remplacer = await this.dialogue.confirmer({
      titre: this.i18n.t('seance.remplacer.titre'),
      message: this.i18n.t('seance.remplacer.message', { titre: this.seanceEnCours.titre() }),
      action: this.i18n.t('seance.remplacer.action'),
      danger: true,
    });
    if (remplacer) this.seanceEnCours.clear();
    return remplacer;
  }
}
