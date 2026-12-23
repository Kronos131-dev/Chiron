import { Component, ElementRef, OnDestroy, inject, viewChild } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Navigation } from './components/shared/navigation/navigation';
import { PastilleSeance } from './components/shared/pastille-seance/pastille-seance';
import { Notifications } from './components/ui/notifications/notifications';
import { NavigationService } from './service/navigation.service';
import { MajApkService } from './service/maj-apk.service';
import { EnvoisService } from './service/envois.service';
import { leverLeRideau, preparerCoquilleNative, quitterApplication } from './service/plateforme';
import { PwaUpdateService } from './service/pwa-update.service';
import { TranslatePipe } from './service/translate.pipe';
import { ongletVoisin } from './shared/navigation';
import { Glissement, brancherGlissement } from './util/glissement-pages';

@Component({
  selector: 'app-root',
  imports: [Navigation, Notifications, PastilleSeance, RouterOutlet, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  private readonly router = inject(Router);
  protected readonly navigation = inject(NavigationService);
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');
  private readonly glissement: Glissement;

  constructor() {
    inject(PwaUpdateService).init();
    inject(MajApkService).init();
    inject(EnvoisService).reprendre();
    this.navigation.premierEcran.then(leverLeRideau);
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

  private changerDOnglet(sens: 1 | -1): void {
    const voisin = ongletVoisin(this.navigation.url(), sens);
    if (voisin) this.router.navigateByUrl(voisin);
  }
}
