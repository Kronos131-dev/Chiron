import { Component, OnInit, computed, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCaretLeft,
  phosphorCaretRight,
  phosphorPlus,
} from '@ng-icons/phosphor-icons/regular';
import { Observable, Subscription } from 'rxjs';
import { ChironApi, DepenseJour } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { vibrerLegerement } from '../../service/haptique';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import {
  BilanDuJour,
  Consommation,
  Journee,
  MACROS_AFFICHEES,
  MOMENTS,
  MomentRepas,
  Quantite,
  RepasPrevu,
  cleUnique,
  fibresPartielles,
  momentPour,
  sommeDesMacros,
} from '../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { decalerLeJour, jourIso, lundiDe } from '../../util/dates';
import { nombreLisible } from '../../util/nombre';
import { HeaderComponent } from '../shared/header/header';
import { BarreMacro } from '../ui/barre-macro/barre-macro';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { ListeVivante } from '../ui/liste-vivante/liste-vivante';
import { AjoutRepas, RepasAjoute } from './ajout-repas/ajout-repas';
import { EditionConsommation } from './edition-consommation/edition-consommation';
import { Micronutriments } from './micronutriments/micronutriments';
import { RoueEnergie } from './roue-energie/roue-energie';

const JOURS = 7;

@Component({
  selector: 'app-nutrition',
  imports: [
    BarreMacro,
    Bouton,
    Etat,
    HeaderComponent,
    ListeVivante,
    NgIcon,
    RoueEnergie,
    TranslatePipe,
  ],
  providers: [provideIcons({ phosphorCaretLeft, phosphorCaretRight, phosphorPlus })],
  templateUrl: './nutrition.html',
})
export class Nutrition implements OnInit {
  protected readonly moments = MOMENTS;
  protected readonly jour = signal(jourIso(new Date()));
  protected readonly journee = signal<Chargement<Journee>>(EN_ATTENTE);
  protected readonly validation = signal<number | null>(null);
  private readonly bilans = signal<BilanDuJour[]>([]);
  private readonly depenses = signal<DepenseJour[]>([]);
  private lecture: Subscription | null = null;

  protected readonly aujourdhui = jourIso(new Date());
  protected readonly estAujourdhui = computed(() => this.jour() === this.aujourdhui);
  protected readonly titre = computed(() => {
    if (this.estAujourdhui()) return this.i18n.t('nav.aujourdhui');
    return this.format({ weekday: 'long', day: 'numeric', month: 'long' }).format(
      this.date(this.jour()),
    );
  });

  protected readonly semaine = computed(() => {
    const lundi = lundiDe(this.jour());
    const lettre = this.format({ weekday: 'narrow' });
    const complet = this.format({ weekday: 'long', day: 'numeric', month: 'long' });
    return Array.from({ length: JOURS }, (_, rang) => {
      const jour = decalerLeJour(lundi, rang);
      const bilan = this.bilans().find((candidat) => candidat.jour === jour);
      const kcal = Math.round(bilan?.total?.kcal ?? 0);
      const objectif = bilan?.objectif?.kcal ?? 0;
      return {
        jour,
        lettre: lettre.format(this.date(jour)),
        numero: Number(jour.slice(8)),
        futur: jour > this.aujourdhui,
        part: objectif ? Math.min(1, kcal / objectif) : kcal ? 1 : 0,
        description: `${complet.format(this.date(jour))}, ${this.nombre(kcal)} kcal`,
      };
    });
  });

  protected readonly resume = computed(() => {
    const journee = this.journee();
    if (journee.etat !== 'pret') return null;
    const { total, objectif, consommations, prevus } = journee.valeur;
    const reste = objectif ? Math.round(objectif.kcal - total.kcal) : 0;
    return {
      kcal: Math.round(total.kcal),
      objectif: objectif?.kcal ?? null,
      vide: !consommations.length,
      phrase: !objectif
        ? this.i18n.t('nutrition.sansObjectif')
        : this.i18n.t(reste >= 0 ? 'nutrition.reste' : 'nutrition.depasse', {
            kcal: this.nombre(Math.abs(reste)),
          }),
      macros: MACROS_AFFICHEES.map((cle) => {
        const partielle =
          cle === 'fibres' && fibresPartielles(consommations.map(({ aliment }) => aliment));
        return {
          cle,
          valeur: total[cle] ?? (partielle ? null : 0),
          objectif: objectif?.[cle] ?? null,
          partielle,
        };
      }),
      repas: MOMENTS.map((moment) => {
        const lignes = consommations.filter((ligne) => ligne.moment === moment);
        return {
          moment,
          lignes,
          prevus: prevus.filter((prevu) => prevu.moment === moment),
          kcal: this.nombre(sommeDesMacros(lignes.map(({ macros }) => macros)).kcal),
        };
      }),
    };
  });

  protected readonly depense = computed(() => {
    const depense = this.depenses().find(({ jour }) => jour === this.jour());
    if (!depense) return null;
    const releveA = this.format({ hour: '2-digit', minute: '2-digit' });
    return {
      kcal: depense.totales,
      releveA: this.estAujourdhui() ? releveA.format(new Date(depense.releveA)) : null,
    };
  });

  readonly ajout = input<string>();

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    this.charger();
    this.reprendreOlympus();
    if (this.ajout()) queueMicrotask(() => this.ajouter());
  }

  protected charger(): void {
    this.lecture?.unsubscribe();
    this.lecture = suivre(this.api.getJournee(this.jour()), this.journee);
    this.chargerLaSemaine();
  }

  protected allerAu(jour: string): void {
    if (jour > this.aujourdhui || jour === this.jour()) return;
    vibrerLegerement();
    this.jour.set(jour);
    this.journee.set(EN_ATTENTE);
    this.charger();
  }

  protected tourner(semaines: 1 | -1): void {
    const vise = decalerLeJour(this.jour(), semaines * JOURS);
    this.allerAu(vise > this.aujourdhui ? this.aujourdhui : vise);
  }

  protected ajouter(moment: MomentRepas = momentPour(new Date())): void {
    this.dialogue
      .ouvrirFeuille<RepasAjoute>(AjoutRepas, { jour: this.jour(), moment })
      .closed.subscribe((repas) => {
        if (repas) this.annoncer(repas);
      });
  }

  protected modifier(consommation: Consommation): void {
    this.dialogue
      .ouvrirFeuille<Journee>(EditionConsommation, { jour: this.jour(), consommation })
      .closed.subscribe((journee) => {
        if (journee) this.afficher(journee);
      });
  }

  protected valider(prevu: RepasPrevu): void {
    this.validation.set(prevu.id);
    this.enregistrer(
      this.api.ajouterRepas({
        cle: `prevu-${prevu.id}-${this.jour()}-${cleUnique().slice(0, 8)}`,
        jour: this.jour(),
        moment: prevu.moment,
        repasPrevuId: prevu.id,
        ...(prevu.recetteId
          ? { recetteId: prevu.recetteId, portions: prevu.quantite }
          : {
              lignes: [
                {
                  alimentId: prevu.aliment!.id,
                  quantiteG: prevu.quantiteG!,
                  unite: prevu.unite ?? 'G',
                  quantite: prevu.quantite,
                },
              ],
            }),
      }),
    );
  }

  protected copierLaVeille(): void {
    const de = decalerLeJour(this.jour(), -1);
    this.enregistrer(this.api.copierRepas({ cle: cleUnique(), de, vers: this.jour() }));
  }

  protected voirLesMicronutriments(): void {
    this.dialogue.ouvrirFeuille(Micronutriments, this.jour());
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  protected quantite({ quantite, unite }: Quantite): string {
    const nombre = nombreLisible(quantite, this.i18n.lang(), 2);
    return `${nombre}\u00a0${this.i18n.t(`nutrition.unite.${unite}`)}`;
  }

  private enregistrer(requete: Observable<RepasAjoute>): void {
    requete.subscribe({
      next: (repas) => {
        this.validation.set(null);
        if (repas.ajoutees.length) this.annoncer(repas);
        else this.notifications.info(this.i18n.t('nutrition.rienACopier'));
      },
      error: () => {
        this.validation.set(null);
        this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible'));
      },
    });
  }

  private annoncer({ journee, ajoutees }: RepasAjoute): void {
    vibrerLegerement();
    this.afficher(journee);
    this.notifications.succes(this.i18n.t('nutrition.enregistre'), {
      libelle: this.i18n.t('common.undo'),
      executer: () => this.annuler(journee.jour, ajoutees),
    });
  }

  private annuler(jour: string, ids: number[]): void {
    this.api.supprimerConsommations(jour, ids).subscribe({
      next: (journee) => this.afficher(journee),
      error: () => this.notifications.erreur(this.i18n.t('nutrition.annulationImpossible')),
    });
  }

  private afficher(journee: Journee): void {
    if (journee.jour === this.jour()) this.journee.set({ etat: 'pret', valeur: journee });
    this.chargerLaSemaine();
  }

  private chargerLaSemaine(): void {
    const lundi = lundiDe(this.jour());
    const dimanche = decalerLeJour(lundi, JOURS - 1);
    this.api.getBilans(lundi, dimanche).subscribe({
      next: (bilans) => this.bilans.set(bilans),
      error: () => undefined,
    });
    this.api.getDepenses(lundi, dimanche).subscribe({
      next: (depenses) => this.depenses.set(depenses),
      error: () => undefined,
    });
  }

  private reprendreOlympus(): void {
    this.api.getImportOlympus().subscribe({
      next: ({ disponible }) => {
        if (!disponible) return;
        this.api.importerOlympus().subscribe({
          next: () => {
            this.notifications.succes(this.i18n.t('nutrition.olympusRepris'));
            this.charger();
          },
          error: () => undefined,
        });
      },
      error: () => undefined,
    });
  }

  private date(jour: string): Date {
    return new Date(`${jour}T12:00:00`);
  }

  private format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB', options);
  }
}
