import { Component, OnInit, computed, effect, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { ChironApi, DepenseJour } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { JOURS_PAR_SEMAINE, JourneeOlympusService } from '../../service/journee-olympus.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { MACROS_AFFICHEES, fibresPartielles } from '../../shared/nutrition';
import { decalerLeJour } from '../../util/dates';
import { nombreLisible } from '../../util/nombre';
import { HeaderComponent } from '../shared/header/header';
import { BarreMacro } from '../ui/barre-macro/barre-macro';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { ChoixJour } from './choix-jour/choix-jour';
import { JourDuPlanning } from './jour-du-planning/jour-du-planning';
import { Micronutriments } from './micronutriments/micronutriments';
import { RepasManges } from './repas-manges/repas-manges';
import { RoueEnergie } from './roue-energie/roue-energie';

@Component({
  selector: 'app-nutrition',
  imports: [
    BarreMacro,
    Bouton,
    ChoixJour,
    Etat,
    HeaderComponent,
    JourDuPlanning,
    RepasManges,
    RoueEnergie,
    TranslatePipe,
  ],
  templateUrl: './nutrition.html',
})
export class Nutrition implements OnInit {
  readonly ajout = input<string>();

  private readonly depenses = signal<DepenseJour[]>([]);

  protected readonly resume = computed(() => {
    const journee = this.journee.journee();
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
      consommations,
      prevus,
    };
  });

  protected readonly depense = computed(() => {
    const depense = this.depenses().find(({ jour }) => jour === this.journee.jour());
    if (!depense) return null;
    const langue = this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
    const heure = new Intl.DateTimeFormat(langue, { hour: '2-digit', minute: '2-digit' });
    return {
      kcal: depense.totales,
      releveA: this.journee.estAujourdhui() ? heure.format(new Date(depense.releveA)) : null,
    };
  });

  constructor(
    protected readonly journee: JourneeOlympusService,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private router: Router,
  ) {
    effect((nettoyer) => {
      const lundi = this.journee.lundi();
      const lecture = untracked(() => this.lireLesDepenses(lundi));
      nettoyer(() => lecture.unsubscribe());
    });
  }

  ngOnInit(): void {
    // WHY: une PWA installée garde l'adresse de ses raccourcis jusqu'à la mise à jour de son
    // manifeste. L'ancien raccourci d'ajout arrive donc encore ici.
    if (this.ajout()) {
      this.router.navigate(['/nutrition/repas'], { replaceUrl: true });
      return;
    }
    this.journee.ouvrir();
    this.reprendreOlympus();
  }

  protected voirLesMicronutriments(): void {
    this.dialogue.ouvrirFeuille(Micronutriments, this.journee.jour());
  }

  protected charger(): void {
    this.journee.charger();
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  private lireLesDepenses(lundi: string) {
    return this.api.getDepenses(lundi, decalerLeJour(lundi, JOURS_PAR_SEMAINE - 1)).subscribe({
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
            this.journee.charger();
          },
          error: () => undefined,
        });
      },
      error: () => undefined,
    });
  }
}
