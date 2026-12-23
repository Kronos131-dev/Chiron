import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, OnInit, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowCounterClockwise,
  phosphorArrowsClockwise,
  phosphorArrowsInSimple,
  phosphorArrowsOutSimple,
  phosphorBarbell,
  phosphorBed,
  phosphorCalendarBlank,
  phosphorCaretLeft,
  phosphorCaretRight,
  phosphorEyeSlash,
  phosphorFlame,
  phosphorHeartbeat,
  phosphorLightning,
  phosphorMoon,
  phosphorPath,
  phosphorPlus,
  phosphorSlidersHorizontal,
  phosphorSneakerMove,
  phosphorTimer,
  phosphorWaveform,
  phosphorWind,
} from '@ng-icons/phosphor-icons/regular';
import { Subject, Subscription, catchError, combineLatest, concatMap, of, startWith } from 'rxjs';
import { ChironApi, SanteCarte, SanteResume, SanteSyncEtat } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import {
  CARTES,
  CartePlacee,
  CleCarte,
  CleMesure,
  DISPOSITION_DORIGINE,
  DonneesSante,
  assemblerLesJours,
  carteARemplir,
  deplacerCarte,
  estSimple,
  mesure,
  moyenneDeReference,
  placerLesCartes,
} from '../../shared/sante';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { decalerLeJour, jourIso } from '../../util/dates';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { ListeVivante } from '../ui/liste-vivante/liste-vivante';
import { Cadran } from './cadran/cadran';
import { CarteActivites } from './carte-activites/carte-activites';
import { CarteCharge } from './carte-charge/carte-charge';
import { CarteCoeur } from './carte-coeur/carte-coeur';
import { CarteEnergie } from './carte-energie/carte-energie';
import { CarteMesure } from './carte-mesure/carte-mesure';
import { CarteRegularite } from './carte-regularite/carte-regularite';
import { CarteScore } from './carte-score/carte-score';
import { CarteStades } from './carte-stades/carte-stades';
import { CarteZones } from './carte-zones/carte-zones';
import { DemandeDeDetail, DetailMesure } from './detail-mesure/detail-mesure';
import { LectureSante } from './lecture-sante';

const JOURS_CONSULTABLES = 90;
const JOURS_CHARGES = 180;
const SCORE_MAX = 100;

@Component({
  selector: 'app-sante',
  imports: [
    Bouton,
    Cadran,
    CarteActivites,
    CarteCharge,
    CarteCoeur,
    CarteEnergie,
    CarteMesure,
    CarteRegularite,
    CarteScore,
    CarteStades,
    CarteZones,
    CdkDrag,
    CdkDropList,
    Etat,
    HeaderComponent,
    ListeVivante,
    NgIcon,
    RouterLink,
    TranslatePipe,
  ],
  providers: [
    provideIcons({
      phosphorArrowCounterClockwise,
      phosphorArrowsClockwise,
      phosphorArrowsInSimple,
      phosphorArrowsOutSimple,
      phosphorBarbell,
      phosphorBed,
      phosphorCalendarBlank,
      phosphorCaretLeft,
      phosphorCaretRight,
      phosphorEyeSlash,
      phosphorFlame,
      phosphorHeartbeat,
      phosphorLightning,
      phosphorMoon,
      phosphorPath,
      phosphorPlus,
      phosphorSlidersHorizontal,
      phosphorSneakerMove,
      phosphorTimer,
      phosphorWaveform,
      phosphorWind,
    }),
  ],
  templateUrl: './sante.html',
  styleUrl: './sante.css',
})
export class Sante implements OnInit {
  protected readonly aujourdhui = jourIso(new Date());
  protected readonly premierJour = decalerLeJour(this.aujourdhui, 1 - JOURS_CONSULTABLES);
  protected readonly jour = signal(this.aujourdhui);
  protected readonly modification = signal(false);
  protected readonly synchronisation = signal(false);
  protected readonly donnees =
    signal<Chargement<DonneesSante & { resume: SanteResume }>>(EN_ATTENTE);
  protected readonly disposition = signal<Chargement<CartePlacee[]>>(EN_ATTENTE);
  private readonly etats = signal<SanteSyncEtat[]>([]);
  private readonly aEnregistrer = new Subject<SanteCarte[]>();
  private chargement: Subscription | null = null;

  protected readonly lien = computed(() => {
    const donnees = this.donnees();
    if (donnees.etat !== 'pret') return null;
    if (!donnees.valeur.resume.linked) return 'nonLie';
    return donnees.valeur.resume.needsReconnect ? 'expire' : null;
  });
  protected readonly jours = computed(() => {
    const donnees = this.donnees();
    return donnees.etat === 'pret'
      ? assemblerLesJours(donnees.valeur, this.aujourdhui, JOURS_CHARGES)
      : [];
  });
  private readonly cartes = computed(() => {
    const disposition = this.disposition();
    const cartes = disposition.etat === 'pret' ? disposition.valeur : DISPOSITION_DORIGINE;
    const jours = this.jours();
    return cartes.filter(({ cle }) => carteARemplir(jours, cle));
  });
  protected readonly affichees = computed(() => this.cartes().filter(({ visible }) => visible));
  protected readonly masquees = computed(() => this.cartes().filter(({ visible }) => !visible));
  protected readonly cadrans = computed(() => {
    const choisi = this.jours().find(({ jour }) => jour === this.jour());
    const lire = (cle: CleMesure) => (choisi ? mesure(cle).lire(choisi) : null);
    const [forme, sommeil, charge] = [lire('forme'), lire('scoreSommeil'), lire('charge')];
    const chargeHabituelle = moyenneDeReference(this.jours(), 'charge', this.jour());
    return [
      { cle: 'forme' as const, valeur: forme, part: forme && forme / SCORE_MAX },
      { cle: 'scoreSommeil' as const, valeur: sommeil, part: sommeil && sommeil / SCORE_MAX },
      {
        cle: 'charge' as const,
        valeur: charge,
        part: charge && chargeHabituelle ? charge / chargeHabituelle : null,
      },
    ].map((cadran) => ({ ...cadran, teinte: mesure(cadran.cle).teinte }));
  });
  protected readonly derniereSynchro = computed(() => {
    const derniere = this.etats()
      .map(({ derniereExecution }) => derniereExecution)
      .filter((instant) => instant !== null)
      .sort()
      .at(-1);
    if (!derniere) return '';
    const jour = derniere.slice(0, 10);
    const heure = this.lire.heure(derniere);
    return jour === this.aujourdhui
      ? this.i18n.t('sante.synchro.aujourdhui', { heure })
      : this.i18n.t('sante.synchro.jour', { jour: this.lire.jourCourt(jour), heure });
  });

  protected readonly estSimple = estSimple;
  protected readonly icone = (cle: CleCarte) => mesure(CARTES[cle]).icone;

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
    protected lire: LectureSante,
    private destruction: DestroyRef,
  ) {
    // WHY: les enregistrements partent un par un, dans l'ordre. En parallèle, une ancienne
    // disposition pourrait arriver après la nouvelle et l'effacer. Ils se terminent même si l'écran
    // se ferme.
    this.aEnregistrer
      .pipe(
        concatMap((cartes) =>
          this.api.enregistrerSanteDisposition(cartes).pipe(
            catchError(() => {
              this.notifications.erreur(this.i18n.t('sante.modifier.echec'));
              return of(null);
            }),
          ),
        ),
      )
      .subscribe();
    this.destruction.onDestroy(() => {
      this.chargement?.unsubscribe();
      this.aEnregistrer.complete();
    });
  }

  ngOnInit(): void {
    this.charger();
    this.chargerLaDisposition();
    this.api
      .getSanteSyncEtat()
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({ next: (etats) => this.etats.set(etats), error: () => undefined });
  }

  protected charger(): void {
    this.chargement?.unsubscribe();
    if (this.donnees().etat === 'echec') this.donnees.set(EN_ATTENTE);
    this.chargement = suivre(
      combineLatest({
        resume: this.api.getSanteResume(),
        jours: this.api.getSanteJours(JOURS_CHARGES),
        nuits: this.api.getSanteSommeil(JOURS_CHARGES),
        activites: this.api.getActivites(JOURS_CHARGES),
        formes: this.api.getSantePreparations(JOURS_CONSULTABLES).pipe(
          startWith([]),
          catchError(() => of([])),
        ),
      }),
      this.donnees,
    );
  }

  protected allerAu(jour: string): void {
    if (jour >= this.premierJour && jour <= this.aujourdhui) this.jour.set(jour);
  }

  protected decaler(jours: number): void {
    this.allerAu(decalerLeJour(this.jour(), jours));
  }

  protected choisirLaDate(evenement: Event): void {
    this.allerAu((evenement.target as HTMLInputElement).value);
  }

  protected synchroniser(): void {
    this.synchronisation.set(true);
    this.api
      .synchroniserLaSante()
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (etats) => {
          this.etats.set(etats);
          this.synchronisation.set(false);
          this.charger();
          if (etats.some(({ statut }) => statut !== 'OK' && statut !== 'VIDE')) {
            this.notifications.info(this.i18n.t('sante.synchro.partielle'));
          }
        },
        error: () => {
          this.synchronisation.set(false);
          this.notifications.erreur(this.i18n.t('sante.synchro.echec'));
        },
      });
  }

  protected ouvrirLeDetail(cle: CleMesure): void {
    this.dialogue.ouvrirFeuille<void, DemandeDeDetail>(DetailMesure, {
      cle,
      jours: this.jours(),
      jour: this.jour(),
    });
  }

  protected ouvrirLaCarte(cle: CleCarte): void {
    this.ouvrirLeDetail(CARTES[cle]);
  }

  protected deposer({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.deplacer(previousIndex, currentIndex);
  }

  protected deplacer(de: number, vers: number): void {
    const cles = this.affichees().map(({ cle }) => cle);
    if (de === vers || vers < 0 || vers >= cles.length) return;
    this.modifier((cartes) => deplacerCarte(cartes, cles, de, vers));
  }

  protected basculer(cle: CleCarte, champ: 'large' | 'visible'): void {
    this.modifier((cartes) =>
      cartes.map((carte) => (carte.cle === cle ? { ...carte, [champ]: !carte[champ] } : carte)),
    );
  }

  protected retablir(): void {
    const disposition = this.disposition();
    if (disposition.etat !== 'pret') return;
    const precedente = disposition.valeur;
    this.disposition.set({ etat: 'pret', valeur: DISPOSITION_DORIGINE });
    this.aEnregistrer.next([]);
    this.notifications.succes(this.i18n.t('sante.modifier.retablie'), {
      libelle: this.i18n.t('common.undo'),
      executer: () => this.modifier(() => precedente),
    });
  }

  private chargerLaDisposition(): void {
    this.api
      .getSanteDisposition()
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (cartes) => this.disposition.set({ etat: 'pret', valeur: placerLesCartes(cartes) }),
        error: () => this.disposition.set({ etat: 'echec' }),
      });
  }

  private modifier(changer: (cartes: CartePlacee[]) => CartePlacee[]): void {
    const disposition = this.disposition();
    if (disposition.etat !== 'pret') return;
    const cartes = changer(disposition.valeur);
    this.disposition.set({ etat: 'pret', valeur: cartes });
    this.aEnregistrer.next(cartes);
  }
}
