import { Component, ElementRef, OnDestroy, inject, viewChild } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Navigation } from './components/shared/navigation/navigation';
import { PastilleSeance } from './components/shared/pastille-seance/pastille-seance';
import { Notifications } from './components/ui/notifications/notifications';
import { ActiveSessionService } from './service/active-session.service';
import { NavigationService } from './service/navigation.service';
import { MajApkService } from './service/maj-apk.service';
import { EnvoisService } from './service/envois.service';
import { leverLeRideau, preparerCoquilleNative, quitterApplication } from './service/plateforme';
import { PwaUpdateService } from './service/pwa-update.service';
import { StatueService } from './service/statue.service';
import { SuiviSeanceService } from './service/suivi-seance.service';
import { TranslatePipe } from './service/translate.pipe';
import { VideosService } from './service/videos.service';
import { ongletVoisin } from './shared/navigation';
import { Glissement, brancherGlissement } from './util/glissement-pages';
import { oublierLesAnciennesVignettes } from './util/anciennes-vignettes';

@Component({
  selector: 'app-root',
  imports: [Navigation, Notifications, PastilleSeance, RouterOutlet, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly router = inject(Router);
  private readonly seance = inject(ActiveSessionService);
  protected readonly navigation = inject(NavigationService);
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');
  private readonly glissement: Glissement;

  constructor() {
    inject(PwaUpdateService).init();
    inject(MajApkService).init();
    inject(SuiviSeanceService).init();
    inject(StatueService);
    inject(EnvoisService).reprendre();
    void inject(VideosService).reprendre();
    void oublierLesAnciennesVignettes();
    this.navigation.premierEcran.then(() => this.reprendreLaSeance()).then(leverLeRideau);
    preparerCoquilleNative(quitterApplication, (chemin) => this.router.navigateByUrl(chemin));
    this.glissement = brancherGlissement(
      document,
      (sens) => this.changerDOnglet(sens),
      (sens) => ongletVoisin(this.navigation.url(), sens) !== null,
    );
  }

  ngOnDestroy(): void {
    this.glissement.detacher();
  }

  // WHY: avec <base href="/">, une ancre #contenu renverrait à l'accueil au lieu de descendre
  // dans la page. Le lien d'évitement déplace donc le focus lui-même.
  protected allerAuContenu(evenement: Event): void {
    evenement.preventDefault();
    this.contenu().nativeElement.focus();
  }

  // WHY: Android peut fermer l'application entre deux séries, téléphone posé. L'athlète qui la rouvre
  // retombait sur l'accueil et croyait sa séance perdue : on le remet devant sa prochaine série.
  private async reprendreLaSeance(): Promise<void> {
    const ailleurs = this.router.url !== '/' || this.router.getCurrentNavigation() !== null;
    if (ailleurs || !this.seance.laisseeEnPlan()) return;
    await this.router.navigate(['/session', this.seance.routineId()]);
  }

  private changerDOnglet(sens: 1 | -1): void {
    const voisin = ongletVoisin(this.navigation.url(), sens);
    if (voisin) this.router.navigateByUrl(voisin);
  }
}
