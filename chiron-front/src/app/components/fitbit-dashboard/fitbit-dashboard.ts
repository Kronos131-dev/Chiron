import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorFlameFill } from '@ng-icons/phosphor-icons/fill';
import {
  phosphorHeartbeat,
  phosphorMoon,
  phosphorSneakerMove,
} from '@ng-icons/phosphor-icons/regular';
import { ChironApi, DepenseJour, FitbitDashboard as TableauFitbit } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { BilanDuJour } from '../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { decalerLeJour, jourIso } from '../../util/dates';
import { nombreLisible } from '../../util/nombre';
import { HeaderComponent } from '../shared/header/header';
import { BarresSemaine } from '../ui/barres-semaine/barres-semaine';
import { Bouton } from '../ui/bouton/bouton';
import { ChiffreVivant } from '../ui/chiffre-vivant/chiffre-vivant';
import { Etat } from '../ui/etat/etat';

const JOURS = 7;

@Component({
  selector: 'app-fitbit-dashboard',
  imports: [
    BarresSemaine,
    Bouton,
    ChiffreVivant,
    Etat,
    HeaderComponent,
    NgIcon,
    RouterLink,
    TranslatePipe,
  ],
  providers: [
    provideIcons({ phosphorFlameFill, phosphorHeartbeat, phosphorMoon, phosphorSneakerMove }),
  ],
  templateUrl: './fitbit-dashboard.html',
  styleUrl: './fitbit-dashboard.css',
})
export class FitbitDashboard implements OnInit {
  protected readonly aujourdhui = jourIso(new Date());
  protected readonly tableau = signal<Chargement<TableauFitbit>>(EN_ATTENTE);
  protected readonly jourChoisi = signal<string | null>(this.aujourdhui);
  private readonly depenses = signal<DepenseJour[]>([]);
  private readonly bilans = signal<BilanDuJour[]>([]);

  private readonly semaine = computed(() =>
    Array.from({ length: JOURS }, (_, rang) => {
      const jour = decalerLeJour(this.aujourdhui, rang - JOURS + 1);
      const depense = this.depenses().find((candidat) => candidat.jour === jour);
      const mangees = this.bilans().find((candidat) => candidat.jour === jour)?.total?.kcal;
      return { jour, depense: depense ?? null, mangees: mangees ? Math.round(mangees) : null };
    }),
  );

  protected readonly barresEnergie = computed(() =>
    this.semaine().map(({ jour, depense, mangees }) => ({
      jour,
      valeurs: [depense?.totales ?? null, mangees],
      description: this.i18n.t('sante.energie.jour', {
        jour: this.nomDuJour(jour),
        brulees: this.kcal(depense?.totales),
        mangees: this.kcal(mangees),
      }),
    })),
  );

  protected readonly energie = computed(() => {
    const choisi = this.semaine().find(({ jour }) => jour === this.jourChoisi());
    if (!this.depenses().length || !choisi) return null;
    const totales = choisi.depense?.totales ?? 0;
    const mouvement = Math.min(totales, choisi.depense?.actives ?? 0);
    const enCours = choisi.jour === this.aujourdhui;
    return {
      titre: enCours ? this.i18n.t('nav.aujourdhui') : this.nomDuJour(choisi.jour),
      totales,
      mangees: choisi.mangees,
      mouvement,
      repos: totales - mouvement,
      releve:
        enCours && choisi.depense
          ? this.i18n.t('sante.energie.releve', { heure: this.heure(choisi.depense.releveA) })
          : '',
    };
  });

  // WHY: la journée en cours est exclue. Le matin, elle compte des calories brûlées depuis minuit
  // face à un seul repas, et ferait croire à un déficit.
  protected readonly moyenne = computed(() => {
    const complets = this.semaine().filter(
      ({ jour, depense, mangees }) => jour !== this.aujourdhui && depense && mangees,
    );
    if (complets.length < 2) return '';
    const ecart = Math.round(
      complets.reduce((somme, { depense, mangees }) => somme + depense!.totales - mangees!, 0) /
        complets.length,
    );
    return this.i18n.t(ecart >= 0 ? 'sante.energie.deficit' : 'sante.energie.surplus', {
      kcal: this.nombre(Math.abs(ecart)),
      jours: complets.length,
    });
  });

  protected readonly suivis = computed(() => {
    const tableau = this.tableau();
    if (tableau.etat !== 'pret' || !tableau.valeur.dataAvailable) return [];
    const { days } = tableau.valeur;
    const choisi = days.find(({ date }) => date === this.jourChoisi());
    return [
      {
        cle: 'sante.pas',
        icone: 'phosphorSneakerMove',
        valeur: this.nombre(choisi?.steps),
        unite: '',
        teintes: ['bg-fibres'],
        jours: days.map(({ date, steps }) => ({
          jour: date,
          valeurs: [steps],
          description: `${this.nomDuJour(date)}, ${this.nombre(steps)}`,
        })),
      },
      {
        cle: 'sante.sommeil',
        icone: 'phosphorMoon',
        valeur: this.nombre(choisi?.sleepHours, 1),
        unite: 'h',
        teintes: ['bg-azur'],
        jours: days.map(({ date, sleepHours }) => ({
          jour: date,
          valeurs: [sleepHours],
          description: `${this.nomDuJour(date)}, ${this.nombre(sleepHours, 1)} h`,
        })),
      },
    ];
  });

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const debut = decalerLeJour(this.aujourdhui, 1 - JOURS);
    this.tableau.set(EN_ATTENTE);
    suivre(this.api.getFitbitDashboard(JOURS), this.tableau);
    this.api.getDepenses(debut, this.aujourdhui).subscribe({
      next: (depenses) => this.depenses.set(depenses),
      error: () => undefined,
    });
    this.api.getBilans(debut, this.aujourdhui).subscribe({
      next: (bilans) => this.bilans.set(bilans),
      error: () => undefined,
    });
  }

  protected nombre(valeur: number | null | undefined, decimales = 0): string {
    return valeur === null || valeur === undefined
      ? '—'
      : nombreLisible(valeur, this.i18n.lang(), decimales);
  }

  private kcal(valeur: number | null | undefined): string {
    return valeur ? `${this.nombre(valeur)} kcal` : '—';
  }

  private nomDuJour(jour: string): string {
    return new Intl.DateTimeFormat(this.langue(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(`${jour}T12:00:00`));
  }

  private heure(instant: string): string {
    return new Intl.DateTimeFormat(this.langue(), { hour: '2-digit', minute: '2-digit' }).format(
      new Date(instant),
    );
  }

  private langue(): string {
    return this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
  }
}
