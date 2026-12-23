import { Injectable, computed, signal } from '@angular/core';
import { Location } from '@angular/common';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { indexDeLOnglet, montreLaNavigation, sectionsDe } from '../shared/navigation';

const PREMIERE_NAVIGATION = 1;

@Injectable({ providedIn: 'root' })
export class NavigationService {
  readonly url = signal(location.pathname + location.search);
  readonly ficheQuittee = signal<number | null>(null);
  // WHY: la page visée peut encore se télécharger. L'onglet répond au doigt, pas au réseau.
  readonly onglet = computed(() => indexDeLOnglet(this.visee() ?? this.url()));
  readonly sections = computed(() => sectionsDe(this.url()));
  readonly visible = computed(() => montreLaNavigation(this.url()));

  readonly premierEcran: Promise<void>;

  private readonly visee = signal<string | null>(null);

  constructor(
    private router: Router,
    private location: Location,
  ) {
    let arriver: () => void = () => undefined;
    this.premierEcran = new Promise((resolve) => (arriver = resolve));
    this.router.events?.subscribe((evenement) => {
      if (evenement instanceof NavigationEnd) requestAnimationFrame(() => arriver());
      if (evenement instanceof NavigationStart) this.visee.set(evenement.url);
      if (evenement instanceof NavigationEnd) this.url.set(evenement.urlAfterRedirects);
      if (
        evenement instanceof NavigationEnd ||
        evenement instanceof NavigationCancel ||
        evenement instanceof NavigationError
      ) {
        this.visee.set(null);
      }
    });
  }

  revenir(): void {
    const etat = this.location.getState() as { navigationId?: number } | null;
    if ((etat?.navigationId ?? PREMIERE_NAVIGATION) > PREMIERE_NAVIGATION) this.location.back();
    else this.router.navigate(['/']);
  }
}
