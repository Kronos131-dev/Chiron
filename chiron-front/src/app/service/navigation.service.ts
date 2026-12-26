import { Injectable, computed, signal } from '@angular/core';
import { Location } from '@angular/common';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import {
  cheminSeul,
  estOlympus,
  indexDeLOnglet,
  montreLaNavigation,
  ongletsDe,
  sectionsDe,
  sectionsHorsOnglet,
} from '../shared/navigation';

const PREMIERE_NAVIGATION = 1;

@Injectable({ providedIn: 'root' })
export class NavigationService {
  readonly url = signal(location.pathname + location.search);
  readonly ficheQuittee = signal<number | null>(null);
  // WHY: la page visée peut encore se télécharger. L'onglet répond au doigt, pas au réseau.
  readonly onglet = computed(() => {
    if (!this.dansOlympus()) return indexDeLOnglet(this.destination());
    return this.onglets().findIndex(({ chemin }) => chemin === cheminSeul(this.destination()));
  });
  readonly dansOlympus = computed(() => estOlympus(this.destination()));
  readonly onglets = computed(() => ongletsDe(this.destination()));
  readonly sections = computed(() => (estOlympus(this.url()) ? [] : sectionsDe(this.url())));
  // WHY: le rail de l'ordinateur ne déplie que les sections d'un onglet. Celles de Progrès, ouvert
  // depuis le compte, n'y figurent pas : l'en-tête les montre donc aussi sur grand écran.
  readonly sectionsHorsRail = computed(() => sectionsHorsOnglet(this.url()));
  readonly visible = computed(() => montreLaNavigation(this.url()));

  readonly premierEcran: Promise<void>;

  private readonly visee = signal<string | null>(null);
  private readonly destination = computed(() => this.visee() ?? this.url());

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
