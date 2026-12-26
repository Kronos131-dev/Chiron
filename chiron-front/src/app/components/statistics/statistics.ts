import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartDataset, PointStyle } from 'chart.js';
import { HeaderComponent } from '../shared/header/header';
import { TranslatePipe } from '../../service/translate.pipe';
import { I18nService } from '../../service/i18n.service';
import { couleurDuTheme } from '../../util/couleurs-theme';
import { AuthService } from '../../service/auth.service';
import { SallesService } from '../../service/salles.service';
import { formatDuration } from '../../util/duration';
import { CompositionGaugeComponent } from './composition-gauge/composition-gauge';
import { COMPOSITION_METRICS, GaugeProfile } from './composition-gauges.config';
import { CourbeDeSalle, courbesParSalle } from './courbes-par-salle';
import {
  ChironApi,
  StatsOverview,
  WeeklyVolumePoint,
  MuscleStats,
  ExerciseListItem,
  ExerciseProgressPoint,
  NutritionStats,
  BodyweightStats,
  BodyCompositionStats,
  RecoveryPoint,
  PerformanceSummary,
  PerformanceExercise,
  UserProfileSetup,
} from '../../service/chiron-api';

type Tab =
  | 'overview'
  | 'force'
  | 'exercices'
  | 'volume'
  | 'corps'
  | 'composition'
  | 'nutrition'
  | 'recup';
type Periode = 30 | 90 | 365 | 3650;
type ProgressMetric = 'e1rm' | 'chargeMax' | 'volume';

const FORMES_DES_SALLES: PointStyle[] = ['circle', 'triangle', 'rect', 'rectRot', 'star'];

/**
 * Page Statistiques : regroupe tous les graphes de l'utilisateur (force, volume,
 * progression par exercice, poids de corps, nutrition, récupération). Mobile-first :
 * navigation par onglets, une section visible à la fois, chargement paresseux par onglet.
 */
@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent,
    BaseChartDirective,
    CompositionGaugeComponent,
    TranslatePipe,
  ],
  templateUrl: './statistics.html',
  styleUrls: ['./statistics.css'],
})
export class Statistics implements OnInit {
  private api = inject(ChironApi);

  /** Exposé au template pour formater les durées (« 72 min » / « — »). */
  protected formatDuration = formatDuration;
  private auth = inject(AuthService);
  private router = inject(Router);
  private i18n = inject(I18nService);
  private salles = inject(SallesService);

  private username = this.auth.getUsername() ?? '';

  private readonly couleurs = computed(() => {
    return {
      orange: couleurDuTheme('serie-1'),
      cyan: couleurDuTheme('serie-2'),
      indigo: couleurDuTheme('serie-4'),
      green: couleurDuTheme('serie-5'),
      red: couleurDuTheme('serie-3'),
      violet: couleurDuTheme('azur'),
      amber: couleurDuTheme('or'),
      grid: couleurDuTheme('trait'),
      text: couleurDuTheme('encre-douce'),
      fond: couleurDuTheme('fond'),
      proteines: couleurDuTheme('proteines'),
      glucides: couleurDuTheme('glucides'),
      lipides: couleurDuTheme('lipides'),
    };
  });

  private get COL() {
    return this.couleurs();
  }

  readonly tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'overview', label: 'stats.tab.overview', icon: 'dashboard' },
    { id: 'force', label: 'stats.tab.force', icon: 'fitness_center' },
    { id: 'exercices', label: 'stats.tab.exercises', icon: 'show_chart' },
    { id: 'volume', label: 'stats.tab.volume', icon: 'bar_chart' },
    { id: 'corps', label: 'stats.tab.body', icon: 'monitor_weight' },
    { id: 'composition', label: 'stats.tab.composition', icon: 'accessibility_new' },
    { id: 'nutrition', label: 'stats.tab.nutrition', icon: 'restaurant' },
    { id: 'recup', label: 'stats.tab.recovery', icon: 'bedtime' },
  ];

  readonly periodes: { value: Periode; label: string }[] = [
    { value: 30, label: 'stats.period.30' },
    { value: 90, label: 'stats.period.90' },
    { value: 365, label: 'stats.period.365' },
    { value: 3650, label: 'stats.period.all' },
  ];

  activeTab = signal<Tab>('overview');
  periode = signal<Periode>(90);

  // Données par onglet
  overview = signal<StatsOverview | null>(null);

  perf = signal<PerformanceSummary | null>(null);
  selectedLift = signal<string | null>(null);
  liftHistory = signal<PerformanceExercise[]>([]);

  exerciseList = signal<ExerciseListItem[]>([]);
  exerciseQuery = signal<string>('');
  selectedExercise = signal<string | null>(null);
  exerciseProgress = signal<ExerciseProgressPoint[]>([]);
  progressMetric = signal<ProgressMetric>('e1rm');

  volume = signal<WeeklyVolumePoint[]>([]);
  muscles = signal<MuscleStats | null>(null);

  bodyweight = signal<BodyweightStats | null>(null);
  bodyComposition = signal<BodyCompositionStats | null>(null);
  /** Profil (taille / sexe / âge / poids) pour le calcul des bornes des jauges. */
  profile = signal<UserProfileSetup | null>(null);
  /** Schéma corporel : afficher la masse musculaire ou la masse grasse par segment. */
  bodySegMode = signal<'muscle' | 'graisse'>('muscle');
  nutrition = signal<NutritionStats | null>(null);
  recovery = signal<RecoveryPoint[]>([]);

  // États de chargement / erreur, par onglet
  loading = signal<Record<Tab, boolean>>({
    overview: false,
    force: false,
    exercices: false,
    volume: false,
    corps: false,
    composition: false,
    nutrition: false,
    recup: false,
  });
  private loaded = new Set<Tab>();

  ngOnInit(): void {
    this.selectTab('overview');
  }

  // ----------------------------------------------------------- Navigation

  selectTab(tab: Tab): void {
    this.activeTab.set(tab);
    if (!this.loaded.has(tab)) {
      this.loadTab(tab);
    }
  }

  changePeriode(p: Periode): void {
    if (p === this.periode()) return;
    this.periode.set(p);
    // Les onglets dépendant de la période doivent être rechargés.
    const dependents: Tab[] = ['volume', 'corps', 'composition', 'nutrition', 'recup'];
    for (const t of dependents) this.loaded.delete(t);
    this.loadTab(this.activeTab());
  }

  private days(): number {
    return this.periode();
  }

  private setLoading(tab: Tab, value: boolean): void {
    this.loading.update((s) => ({ ...s, [tab]: value }));
  }

  private loadTab(tab: Tab): void {
    this.setLoading(tab, true);
    switch (tab) {
      case 'overview':
        this.api.getStatsOverview().subscribe({
          next: (d) => {
            this.overview.set(d);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'force':
        this.api.getPerformanceSummary(this.username).subscribe({
          next: (d) => {
            const summary = d as PerformanceSummary;
            this.perf.set(summary);
            const withRecord = summary.exercises.find((e) => e.recordedAt);
            if (withRecord && !this.selectedLift()) this.selectLift(withRecord.exerciseType);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'exercices':
        this.salles.charger();
        this.api.getStatsExercises().subscribe({
          next: (d) => {
            this.exerciseList.set(d);
            if (d.length && !this.selectedExercise()) this.selectExercise(d[0].nom);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'volume': {
        const weeks = Math.min(Math.max(Math.ceil(this.days() / 7), 4), 52);
        let pending = 2;
        const fin = () => {
          if (--pending === 0) this.done(tab);
        };
        this.api.getStatsVolume(weeks).subscribe({
          next: (d) => {
            this.volume.set(d);
            fin();
          },
          error: fin,
        });
        this.api.getStatsMuscles(this.days()).subscribe({
          next: (d) => {
            this.muscles.set(d);
            fin();
          },
          error: fin,
        });
        break;
      }
      case 'corps':
        this.api.getStatsBodyweight(this.days()).subscribe({
          next: (d) => {
            this.bodyweight.set(d);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'composition':
        if (this.profile() == null) {
          this.api
            .getProfileSetup()
            .subscribe({ next: (p) => this.profile.set(p), error: () => {} });
        }
        this.api.getStatsBodyComposition(this.days()).subscribe({
          next: (d) => {
            this.bodyComposition.set(d);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'nutrition':
        this.api.getStatsNutrition(Math.min(this.days(), 365)).subscribe({
          next: (d) => {
            this.nutrition.set(d);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
      case 'recup':
        this.api.getRecovery(Math.min(this.days(), 90)).subscribe({
          next: (d) => {
            this.recovery.set(d);
            this.done(tab);
          },
          error: () => this.done(tab),
        });
        break;
    }
  }

  private done(tab: Tab): void {
    this.loaded.add(tab);
    this.setLoading(tab, false);
  }

  // ----------------------------------------------------------- Force

  selectLift(type: string): void {
    this.selectedLift.set(type);
    this.api.getPerformanceHistory(this.username, type).subscribe({
      next: (d) => this.liftHistory.set((d as PerformanceExercise[]).slice().reverse()),
      error: () => this.liftHistory.set([]),
    });
  }

  liftChart = computed<ChartData<'line'>>(() => {
    const h = this.liftHistory();
    return {
      labels: h.map((p) => this.dateLabel(p.recordedAt)),
      datasets: [
        {
          data: h.map((p) => p.rm1Estime ?? 0),
          label: this.i18n.t('stats.chart.e1rm'),
          borderColor: this.COL.orange,
          backgroundColor: this.hexA(this.COL.orange, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          pointBackgroundColor: this.COL.orange,
        },
      ],
    };
  });

  // ----------------------------------------------------------- Exercices

  filteredExercises = computed<ExerciseListItem[]>(() => {
    const q = this.exerciseQuery().trim().toLowerCase();
    const list = this.exerciseList();
    if (!q) return list.slice(0, 30);
    return list.filter((e) => e.nom.toLowerCase().includes(q)).slice(0, 30);
  });

  selectExercise(nom: string): void {
    this.selectedExercise.set(nom);
    this.api.getStatsExerciseProgress(nom).subscribe({
      next: (d) => this.exerciseProgress.set(d),
      error: () => this.exerciseProgress.set([]),
    });
  }

  setMetric(m: ProgressMetric): void {
    this.progressMetric.set(m);
  }

  protected readonly courbesDesSalles = computed(() =>
    courbesParSalle(this.exerciseProgress(), this.salles.salles()),
  );

  private courbeDeSalle({ salle, rang, points }: CourbeDeSalle): ChartDataset<'line'> {
    const metric = this.progressMetric();
    const { orange, cyan, red, indigo, green, text } = this.COL;
    const couleur = rang === null ? text : [orange, cyan, red, indigo, green][rang];
    return {
      data: points.map((point) => point?.[metric] ?? null),
      label: salle ?? this.i18n.t('stats.autresSeances'),
      borderColor: couleur,
      backgroundColor: couleur,
      borderWidth: 2,
      pointStyle: rang === null ? 'circle' : FORMES_DES_SALLES[rang],
      pointRadius: 4,
      spanGaps: true,
      tension: 0.3,
    };
  }

  exerciseChart = computed<ChartData<'line'>>(() => {
    const pts = this.exerciseProgress();
    const metric = this.progressMetric();
    const courbes = this.courbesDesSalles();
    if (courbes.length) {
      return {
        labels: pts.map((p) => this.dateLabel(p.date)),
        datasets: courbes.map((courbe) => this.courbeDeSalle(courbe)),
      };
    }
    const label =
      metric === 'e1rm'
        ? this.i18n.t('stats.chart.e1rm')
        : metric === 'chargeMax'
          ? this.i18n.t('stats.chart.maxLoad')
          : this.i18n.t('stats.chart.volumeKg');
    const color =
      metric === 'e1rm'
        ? this.COL.orange
        : metric === 'chargeMax'
          ? this.COL.cyan
          : this.COL.indigo;
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p[metric]),
          label,
          borderColor: color,
          backgroundColor: this.hexA(color, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
      ],
    };
  });

  // ----------------------------------------------------------- Volume / muscles

  volumeChart = computed<ChartData<'bar'>>(() => {
    const v = this.volume();
    return {
      labels: v.map((p) => p.label),
      datasets: [
        {
          data: v.map((p) => p.tonnage),
          label: this.i18n.t('stats.chart.tonnage'),
          backgroundColor: this.hexA(this.COL.orange, 0.55),
          borderRadius: 4,
        },
      ],
    };
  });

  sessionsChart = computed<ChartData<'bar'>>(() => {
    const v = this.volume();
    return {
      labels: v.map((p) => p.label),
      datasets: [
        {
          data: v.map((p) => p.nbSeances),
          label: this.i18n.t('stats.chart.sessions'),
          backgroundColor: this.hexA(this.COL.cyan, 0.55),
          borderRadius: 4,
        },
      ],
    };
  });

  /** Vrai si au moins une semaine a une durée moyenne renseignée. */
  hasDuree = computed<boolean>(() => this.volume().some((p) => p.dureeMoyenneMin != null));

  dureeChart = computed<ChartData<'bar'>>(() => {
    const v = this.volume();
    return {
      labels: v.map((p) => p.label),
      datasets: [
        {
          data: v.map((p) => p.dureeMoyenneMin ?? 0),
          label: this.i18n.t('stats.chart.avgDuration'),
          backgroundColor: this.hexA(this.COL.indigo, 0.55),
          borderRadius: 4,
        },
      ],
    };
  });

  muscleChart = computed<ChartData<'doughnut'>>(() => {
    const m = this.muscles();
    const items = m?.muscles ?? [];
    const series = [this.COL.orange, this.COL.cyan, this.COL.red, this.COL.indigo, this.COL.green];
    const palette = [1, 0.65, 0.35].flatMap((opacite) =>
      series.map((couleur) => this.hexA(couleur, opacite)),
    );
    return {
      labels: items.map((i) => this.muscleLabel(i.muscle)),
      datasets: [
        {
          data: items.map((i) => i.tonnage),
          backgroundColor: items.map((_, idx) => palette[idx % palette.length]),
          borderColor: this.COL.fond,
          borderWidth: 2,
        },
      ],
    };
  });

  // ----------------------------------------------------------- Corps

  bodyweightChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyweight()?.points ?? [];
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p.poids),
          label: this.i18n.t('stats.chart.weight'),
          borderColor: this.COL.green,
          backgroundColor: this.hexA(this.COL.green, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
      ],
    };
  });

  // ----------------------------------------------------- Composition (Visbody)

  /** Poids / masse musculaire / masse grasse (kg) sur le même graphe. */
  compositionMassChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    const labels = pts.map((p) => this.dateLabel(p.date));
    return {
      labels,
      datasets: [
        {
          data: pts.map((p) => p.poids),
          label: this.i18n.t('stats.chart.weight'),
          borderColor: this.COL.orange,
          backgroundColor: this.hexA(this.COL.orange, 0.12),
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.masseMusculaire),
          label: this.i18n.t('stats.chart.muscleMass'),
          borderColor: this.COL.green,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.mgc),
          label: this.i18n.t('stats.chart.fatMass'),
          borderColor: this.COL.red,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
      ],
    };
  });

  /** Indices : taux de graisse (%), IMC, graisse viscérale. */
  compositionFatChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p.tgcPct),
          label: this.i18n.t('stats.chart.fatPct'),
          borderColor: this.COL.amber,
          backgroundColor: this.hexA(this.COL.amber, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.imc),
          label: this.i18n.t('stats.chart.bmi'),
          borderColor: this.COL.cyan,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.graisseViscerale),
          label: this.i18n.t('stats.chart.visceralFat'),
          borderColor: this.COL.violet,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
      ],
    };
  });

  /** Masse musculaire squelettique (MMS) et masse maigre (MMC). */
  compositionMuscleChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p.mms),
          label: this.i18n.t('stats.chart.skeletalMuscle'),
          borderColor: this.COL.green,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.mmc),
          label: this.i18n.t('stats.chart.leanMass'),
          borderColor: this.COL.indigo,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.masseProteine),
          label: this.i18n.t('stats.chart.protein'),
          borderColor: this.COL.violet,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
      ],
    };
  });

  /** Eau corporelle : totale, intra et extracellulaire (kg). */
  compositionWaterChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p.eauTotale),
          label: this.i18n.t('stats.chart.totalWater'),
          borderColor: this.COL.cyan,
          backgroundColor: this.hexA(this.COL.cyan, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.eauIntra),
          label: this.i18n.t('stats.chart.intracellular'),
          borderColor: this.COL.green,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
        {
          data: pts.map((p) => p.eauExtra),
          label: this.i18n.t('stats.chart.extracellular'),
          borderColor: this.COL.indigo,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
      ],
    };
  });

  /** Métabolisme de base (kcal/j). */
  compositionMbChart = computed<ChartData<'line'>>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    return {
      labels: pts.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: pts.map((p) => p.mbKcal),
          label: this.i18n.t('stats.chart.bmr'),
          borderColor: this.COL.orange,
          backgroundColor: this.hexA(this.COL.orange, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          spanGaps: true,
        },
      ],
    };
  });

  // ----- Schéma corporel (dernier scan) -----

  /** Dernier scan disponible (le plus récent). */
  latestComposition = computed<BodyCompositionStats['points'][number] | null>(() => {
    const pts = this.bodyComposition()?.points ?? [];
    return pts.length ? pts[pts.length - 1] : null;
  });

  setBodySegMode(m: 'muscle' | 'graisse'): void {
    this.bodySegMode.set(m);
  }

  /** Valeurs des 5 segments selon le mode (muscle / graisse) pour le dernier scan. */
  bodySegments = computed(() => {
    const p = this.latestComposition();
    if (!p) return null;
    return this.bodySegMode() === 'muscle'
      ? {
          brasG: p.muscleBrasGauche,
          brasD: p.muscleBrasDroit,
          tronc: p.muscleTronc,
          jambeG: p.muscleJambeGauche,
          jambeD: p.muscleJambeDroite,
        }
      : {
          brasG: p.mgcBrasGauche,
          brasD: p.mgcBrasDroit,
          tronc: p.mgcTronc,
          jambeG: p.mgcJambeGauche,
          jambeD: p.mgcJambeDroite,
        };
  });

  /** Couleur du schéma selon le mode. */
  bodySegColor = computed<string>(() =>
    this.bodySegMode() === 'muscle' ? this.COL.green : this.COL.orange,
  );

  bodySegFill = computed<string>(() => this.hexA(this.bodySegColor(), 0.22));

  /** Formate une valeur numérique (2 décimales max) ou « — » si absente. */
  fmt(v: number | null | undefined, suffix = ''): string {
    if (v == null) return '—';
    return Math.round(v * 100) / 100 + suffix;
  }

  /**
   * Jauges du dernier scan : pour chaque métrique, sa valeur et les bornes des zones
   * calculées depuis le profil. `spec` est `null` si le profil est insuffisant ou la
   * valeur absente → affichage en simple valeur (fallback).
   */
  compositionGauges = computed(() => {
    const p = this.latestComposition();
    if (!p) return [];
    const prof = this.toGaugeProfile(this.profile(), p.poids);
    return COMPOSITION_METRICS.map((def) => {
      const value = p[def.key] as number | null;
      const spec = value == null ? null : def.spec(prof, value);
      return { def, value, spec };
    });
  });

  /** Construit le profil normalisé ; le poids du scan prime sur celui du profil. */
  private toGaugeProfile(prof: UserProfileSetup | null, scanPoids: number | null): GaugeProfile {
    return {
      tailleM: prof?.tailleCm != null ? prof.tailleCm / 100 : null,
      sexe: prof?.sexe ?? null,
      age: prof?.dateNaissance ? this.ageFrom(prof.dateNaissance) : null,
      poids: scanPoids ?? prof?.poidsCorps ?? null,
    };
  }

  /** Âge en années à partir d'une date ISO (YYYY-MM-DD). */
  private ageFrom(iso: string): number | null {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age;
  }

  // ----------------------------------------------------------- Nutrition

  caloriesChart = computed<ChartData<'line'>>(() => {
    const j = this.nutrition()?.jours ?? [];
    return {
      labels: j.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: j.map((p) => p.kcal),
          label: this.i18n.t('stats.chart.calories'),
          borderColor: this.COL.orange,
          backgroundColor: this.hexA(this.COL.orange, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          spanGaps: true,
        },
        {
          data: j.map((p) => p.targetKcal),
          label: this.i18n.t('stats.chart.target'),
          borderColor: this.COL.cyan,
          borderDash: [6, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          spanGaps: true,
        },
      ],
    };
  });

  macrosChart = computed<ChartData<'line'>>(() => {
    const j = this.nutrition()?.jours ?? [];
    return {
      labels: j.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: j.map((p) => p.proteines),
          label: this.i18n.t('stats.chart.proteinsG'),
          borderColor: this.COL.proteines,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 0,
          spanGaps: true,
        },
        {
          data: j.map((p) => p.glucides),
          label: this.i18n.t('stats.chart.carbsG'),
          borderColor: this.COL.glucides,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 0,
          spanGaps: true,
        },
        {
          data: j.map((p) => p.lipides),
          label: this.i18n.t('stats.chart.fatsG'),
          borderColor: this.COL.lipides,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 0,
          spanGaps: true,
        },
      ],
    };
  });

  macrosDoughnut = computed<ChartData<'doughnut'>>(() => {
    const n = this.nutrition();
    const p = n?.moyProteines ?? 0;
    const g = n?.moyGlucides ?? 0;
    const l = n?.moyLipides ?? 0;
    return {
      labels: [
        this.i18n.t('stats.chart.proteins'),
        this.i18n.t('stats.chart.carbs'),
        this.i18n.t('stats.chart.fats'),
      ],
      datasets: [
        {
          data: [p, g, l],
          backgroundColor: [this.COL.proteines, this.COL.glucides, this.COL.lipides],
          borderColor: this.COL.fond,
          borderWidth: 2,
        },
      ],
    };
  });

  // ----------------------------------------------------------- Récup

  sleepChart = computed<ChartData<'line'>>(() => {
    const r = this.recoveryChrono();
    return {
      labels: r.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: r.map((p) => p.sommeilHeures),
          label: this.i18n.t('stats.chart.sleep'),
          borderColor: this.COL.indigo,
          backgroundColor: this.hexA(this.COL.indigo, 0.15),
          fill: true,
          tension: 0.3,
          pointRadius: 2,
          spanGaps: true,
        },
      ],
    };
  });

  wellbeingChart = computed<ChartData<'line'>>(() => {
    const r = this.recoveryChrono();
    return {
      labels: r.map((p) => this.dateLabel(p.date)),
      datasets: [
        {
          data: r.map((p) => p.energie),
          label: this.i18n.t('stats.chart.energy'),
          borderColor: this.COL.green,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 2,
          spanGaps: true,
        },
        {
          data: r.map((p) => p.fatigue),
          label: this.i18n.t('stats.chart.fatigue'),
          borderColor: this.COL.red,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 2,
          spanGaps: true,
        },
        {
          data: r.map((p) => p.stress),
          label: this.i18n.t('stats.chart.stress'),
          borderColor: this.COL.amber,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 2,
          spanGaps: true,
        },
        {
          data: r.map((p) => p.courbatures),
          label: this.i18n.t('stats.chart.soreness'),
          borderColor: this.COL.violet,
          backgroundColor: 'transparent',
          tension: 0.3,
          pointRadius: 2,
          spanGaps: true,
        },
      ],
    };
  });

  private recoveryChrono(): RecoveryPoint[] {
    return this.recovery()
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  // ----------------------------------------------------------- Options chart

  readonly lineOptions = computed<ChartConfiguration<'line'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: this.COL.text, boxWidth: 12, font: { size: 11 } } } },
    scales: {
      x: {
        ticks: { color: this.COL.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        grid: { color: this.COL.grid },
      },
      y: { ticks: { color: this.COL.text }, grid: { color: this.COL.grid }, beginAtZero: true },
    },
  }));

  readonly exerciseOptions = computed<ChartConfiguration<'line'>['options']>(() => ({
    ...this.lineOptions(),
    plugins: {
      legend: {
        labels: {
          color: this.COL.text,
          boxWidth: 12,
          font: { size: 11 },
          usePointStyle: this.courbesDesSalles().length > 0,
          boxHeight: 8,
        },
      },
    },
  }));

  readonly barOptions = computed<ChartConfiguration<'bar'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: this.COL.text, boxWidth: 12, font: { size: 11 } } } },
    scales: {
      x: {
        ticks: { color: this.COL.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 },
        grid: { color: this.COL.grid },
      },
      y: { ticks: { color: this.COL.text }, grid: { color: this.COL.grid }, beginAtZero: true },
    },
  }));

  readonly wellbeingOptions = computed<ChartConfiguration<'line'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: this.COL.text, boxWidth: 12, font: { size: 11 } } } },
    scales: {
      x: {
        ticks: { color: this.COL.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        grid: { color: this.COL.grid },
      },
      y: {
        ticks: { color: this.COL.text, stepSize: 1 },
        grid: { color: this.COL.grid },
        min: 0,
        max: 5,
      },
    },
  }));

  readonly doughnutOptions = computed<ChartConfiguration<'doughnut'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: this.COL.text, boxWidth: 12, font: { size: 11 } },
      },
    },
  }));

  /** Comme lineOptions mais Y auto-échelle (les masses ne partent pas de 0). */
  readonly compositionOptions = computed<ChartConfiguration<'line'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: this.COL.text, boxWidth: 12, font: { size: 11 } } } },
    scales: {
      x: {
        ticks: { color: this.COL.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        grid: { color: this.COL.grid },
      },
      y: { ticks: { color: this.COL.text }, grid: { color: this.COL.grid }, beginAtZero: false },
    },
  }));

  // ----------------------------------------------------------- Helpers

  ouvrirLaNutrition() {
    this.router.navigate(['/nutrition']);
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  ouvrirExports(): void {
    this.router.navigate(['/exports']);
  }

  tierClass(level: number | undefined | null): string {
    return `tier-${level ?? 1}`;
  }

  hasLiftRecord(e: PerformanceExercise): boolean {
    return e.recordedAt != null;
  }

  /** Étiquette « jj/MM » à partir d'une date/datetime ISO, sans décalage de fuseau. */
  dateLabel(iso: string | null): string {
    if (!iso) return '';
    return iso.slice(8, 10) + '/' + iso.slice(5, 7);
  }

  muscleLabel(key: string): string {
    const fr: Record<string, string> = {
      PECTORAUX: 'Pectoraux',
      DOS: 'Dos',
      EPAULES: 'Épaules',
      BICEPS: 'Biceps',
      TRICEPS: 'Triceps',
      ABDOMINAUX: 'Abdos',
      QUADRICEPS: 'Quadriceps',
      ISCHIO_JAMBIERS: 'Ischios',
      FESSIERS: 'Fessiers',
      MOLLETS: 'Mollets',
      AVANT_BRAS: 'Avant-bras',
      TRAPEZES: 'Trapèzes',
      LOMBAIRES: 'Lombaires',
      ADDUCTEURS: 'Adducteurs',
      ABDUCTEURS: 'Abducteurs',
      CARDIO: 'Cardio',
    };
    const en: Record<string, string> = {
      PECTORAUX: 'Chest',
      DOS: 'Back',
      EPAULES: 'Shoulders',
      BICEPS: 'Biceps',
      TRICEPS: 'Triceps',
      ABDOMINAUX: 'Abs',
      QUADRICEPS: 'Quads',
      ISCHIO_JAMBIERS: 'Hamstrings',
      FESSIERS: 'Glutes',
      MOLLETS: 'Calves',
      AVANT_BRAS: 'Forearms',
      TRAPEZES: 'Traps',
      LOMBAIRES: 'Lower back',
      ADDUCTEURS: 'Adductors',
      ABDUCTEURS: 'Abductors',
      CARDIO: 'Cardio',
    };
    const map = this.i18n.lang() === 'en' ? en : fr;
    return map[key] ?? key;
  }

  private hexA(hex: string, alpha: number): string {
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
}
