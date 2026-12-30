import { Injectable, computed, signal } from '@angular/core';
import { PAS_DE_REPOS, REPOS_PAR_DEFAUT, ReposPrefs } from '../shared/repos';
import { sonnerLaReprise, unlockAudio } from '../util/escargophone';
import { ChironApi } from './chiron-api';
import { vibrerFort } from './haptique';
import { I18nService } from './i18n.service';
import { estNatif } from './plateforme';
import { EtatRepos, confierLeRepos, annulerLeRepos, suivreLeReposNatif } from './repos-natif';

const CADENCE_MS = 250;
const SECONDE_MS = 1000;
const CLE = 'chiron.repos.prefs';
const CLE_EN_COURS = 'chiron.repos.enCours';
const RETARD_ACCEPTE_S = 2;

@Injectable({ providedIn: 'root' })
export class ReposService {
  readonly duree = signal(0);
  readonly restant = signal(0);
  readonly enCours = computed(() => this.restant() > 0);
  readonly part = computed(() => (this.duree() ? Math.min(1, this.restant() / this.duree()) : 0));
  readonly prefs = signal<ReposPrefs>(this.lireLesPrefs());

  private fin = 0;
  private suite = '';
  private minuterie: ReturnType<typeof setInterval> | null = null;

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
  ) {
    this.suivre(this.lireLeReposEnCours());
    suivreLeReposNatif((etat) => this.suivre(etat));
  }

  charger(): void {
    this.api.getReposPrefs().subscribe({
      next: (prefs) => this.garder(prefs),
      error: () => undefined,
    });
  }

  regler(changement: Partial<ReposPrefs>): void {
    const prefs = { ...this.prefs(), ...changement };
    this.garder(prefs);
    this.api.updateReposPrefs(prefs).subscribe({ error: () => undefined });
  }

  demarrer(duree: number, suite?: string): void {
    this.suite = suite ?? '';
    if (!estNatif()) unlockAudio();
    this.suivre({ fin: Date.now() + duree * SECONDE_MS, duree });
    this.confier();
  }

  ajuster(secondes: number): void {
    if (!this.enCours()) return;
    const duree = Math.max(PAS_DE_REPOS, this.duree() + secondes);
    this.fin += (duree - this.duree()) * SECONDE_MS;
    this.duree.set(duree);
    this.compter();
    if (this.enCours()) this.confier();
  }

  arreter(): void {
    this.eteindre();
    this.retenir(null);
    annulerLeRepos();
  }

  private suivre({ fin, duree }: EtatRepos): void {
    this.fin = fin;
    this.duree.set(duree);
    if (fin <= Date.now()) {
      this.eteindre();
      return;
    }
    this.restant.set((fin - Date.now()) / SECONDE_MS);
    this.minuterie ??= setInterval(() => this.compter(), CADENCE_MS);
  }

  private confier(): void {
    const etat = { fin: this.fin, duree: this.duree() };
    this.retenir(etat);
    confierLeRepos(etat, {
      titre: this.i18n.t('repos.notif.titre'),
      suite: this.suite ? this.i18n.t('repos.notif.suite', { nom: this.suite }) : '',
      fini: this.i18n.t('repos.notif.fini'),
      plus: this.i18n.t('repos.notif.plus'),
      passer: this.i18n.t('repos.notif.passer'),
    });
  }

  private eteindre(): void {
    if (this.minuterie !== null) clearInterval(this.minuterie);
    this.minuterie = null;
    this.restant.set(0);
  }

  private compter(): void {
    const restant = (this.fin - Date.now()) / SECONDE_MS;
    if (restant > 0) {
      this.restant.set(restant);
      return;
    }
    this.eteindre();
    this.retenir(null);
    if (-restant < RETARD_ACCEPTE_S) this.annoncerLaReprise();
  }

  // WHY: aucun navigateur d'iPhone ne sait vibrer. Sur le site, la reprise se signale donc aussi par
  // un son.
  private annoncerLaReprise(): void {
    if (document.visibilityState === 'visible') vibrerFort();
    if (!estNatif()) sonnerLaReprise();
  }

  private garder(prefs: ReposPrefs): void {
    this.prefs.set(prefs);
    try {
      localStorage.setItem(CLE, JSON.stringify(prefs));
    } catch {
      return;
    }
  }

  private retenir(etat: EtatRepos | null): void {
    try {
      if (etat) localStorage.setItem(CLE_EN_COURS, JSON.stringify(etat));
      else localStorage.removeItem(CLE_EN_COURS);
    } catch {
      return;
    }
  }

  private lireLeReposEnCours(): EtatRepos {
    try {
      return { fin: 0, duree: 0, ...JSON.parse(localStorage.getItem(CLE_EN_COURS) ?? '{}') };
    } catch {
      return { fin: 0, duree: 0 };
    }
  }

  private lireLesPrefs(): ReposPrefs {
    try {
      return { ...REPOS_PAR_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') };
    } catch {
      return REPOS_PAR_DEFAUT;
    }
  }
}
