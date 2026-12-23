import { Injectable, computed, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { estOlympus } from '../shared/navigation';
import { BilanDuJour, Journee, RepasAjoute } from '../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../util/chargement';
import { decalerLeJour, jourIso, lundiDe } from '../util/dates';
import { ChironApi } from './chiron-api';
import { vibrerLegerement } from './haptique';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';

export const JOURS_PAR_SEMAINE = 7;

@Injectable({ providedIn: 'root' })
export class JourneeOlympusService {
  readonly aujourdhui = signal(jourIso(new Date()));
  readonly jour = signal(this.aujourdhui());
  readonly journee = signal<Chargement<Journee>>(EN_ATTENTE);
  readonly bilans = signal<BilanDuJour[]>([]);
  readonly estAujourdhui = computed(() => this.jour() === this.aujourdhui());
  readonly lundi = computed(() => lundiDe(this.jour()));

  private lectures: Subscription[] = [];

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
    private notifications: NotificationService,
    router: Router,
  ) {
    router.events.subscribe((evenement) => {
      if (evenement instanceof NavigationEnd && !estOlympus(evenement.urlAfterRedirects)) {
        this.oublier();
      }
    });
  }

  ouvrir(): void {
    if (this.aujourdhui() !== jourIso(new Date())) this.oublier();
    this.charger();
  }

  charger(): void {
    this.interrompre();
    this.lectures.push(suivre(this.api.getJournee(this.jour()), this.journee));
    this.chargerLaSemaine();
  }

  allerAu(jour: string): void {
    if (jour > this.aujourdhui() || jour === this.jour()) return;
    vibrerLegerement();
    this.jour.set(jour);
    this.journee.set(EN_ATTENTE);
    this.charger();
  }

  tourner(semaines: 1 | -1): void {
    const vise = decalerLeJour(this.jour(), semaines * JOURS_PAR_SEMAINE);
    this.allerAu(vise > this.aujourdhui() ? this.aujourdhui() : vise);
  }

  afficher(journee: Journee): void {
    if (journee.jour === this.jour()) {
      this.interrompre();
      this.journee.set({ etat: 'pret', valeur: journee });
    }
    this.chargerLaSemaine();
  }

  enregistrer(requete: Observable<RepasAjoute>, terminer: () => void): void {
    requete.subscribe({
      next: (repas) => {
        terminer();
        if (repas.ajoutees.length) this.annoncer(repas);
        else this.notifications.info(this.i18n.t('nutrition.rienACopier'));
      },
      error: () => {
        terminer();
        this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible'));
      },
    });
  }

  annoncer({ journee, ajoutees }: RepasAjoute): void {
    vibrerLegerement();
    this.afficher(journee);
    this.notifications.succes(this.i18n.t('nutrition.enregistre'), {
      libelle: this.i18n.t('common.undo'),
      executer: () => this.retirer(journee.jour, ajoutees),
    });
  }

  retirer(jour: string, ids: number[]): void {
    this.api.supprimerConsommations(jour, ids).subscribe({
      next: (journee) => this.afficher(journee),
      error: () => this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible')),
    });
  }

  private chargerLaSemaine(): void {
    this.lectures.push(
      this.api
        .getBilans(this.lundi(), decalerLeJour(this.lundi(), JOURS_PAR_SEMAINE - 1))
        .subscribe({ next: (bilans) => this.bilans.set(bilans), error: () => undefined }),
    );
  }

  private oublier(): void {
    this.interrompre();
    this.aujourdhui.set(jourIso(new Date()));
    this.jour.set(this.aujourdhui());
    this.journee.set(EN_ATTENTE);
    this.bilans.set([]);
  }

  private interrompre(): void {
    this.lectures.forEach((lecture) => lecture.unsubscribe());
    this.lectures = [];
  }
}
