import { Component, OnDestroy, computed, signal } from '@angular/core';
import { ActiveSessionService } from '../../../service/active-session.service';
import { LancementSeanceService } from '../../../service/lancement-seance.service';
import { NavigationService } from '../../../service/navigation.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { chronometre } from '../../../util/duration';

const SECONDE_MS = 1000;

@Component({
  selector: 'app-pastille-seance',
  imports: [TranslatePipe],
  templateUrl: './pastille-seance.html',
})
export class PastilleSeance implements OnDestroy {
  private readonly maintenant = signal(Date.now());
  private readonly minuterie = setInterval(() => this.maintenant.set(Date.now()), SECONDE_MS);

  protected readonly visible = computed(() => {
    const url = this.navigation.url();
    const dejaProposee = url === '/' || url.startsWith('/session');
    return this.seance.routineId() !== null && !dejaProposee;
  });
  protected readonly temps = computed(() => {
    const debut = this.seance.startedAt();
    if (!debut) return null;
    return chronometre((this.maintenant() - new Date(debut).getTime()) / SECONDE_MS);
  });

  constructor(
    protected readonly seance: ActiveSessionService,
    protected readonly lancement: LancementSeanceService,
    private navigation: NavigationService,
  ) {}

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
  }
}
