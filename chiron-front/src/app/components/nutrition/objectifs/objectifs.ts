import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorTrash } from '@ng-icons/phosphor-icons/regular';
import { finalize } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  ButNutrition,
  ImportOlympus,
  MACROS_DETAILLEES,
  Macros,
  NiveauActivite,
  ObjectifNutrition,
  Pesee,
} from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { decalerLeJour, jourIso } from '../../../util/dates';
import { nombreLisible } from '../../../util/nombre';
import { HeaderComponent } from '../../shared/header/header';
import { Bouton } from '../../ui/bouton/bouton';
import { CaseNombre } from '../../ui/case-nombre/case-nombre';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Compteur } from '../../ui/compteur/compteur';
import { Etat } from '../../ui/etat/etat';
import { OptionSegment, Segments } from '../../ui/segments/segments';
import { TotalMacros } from '../../ui/total-macros/total-macros';

const FENETRE_JOURS = 90;
const PESEES_VISIBLES = 8;
const LARGEUR = 320;
const HAUTEUR = 120;
const MARGE = 8;

@Component({
  selector: 'app-objectifs-nutrition',
  imports: [
    Bouton,
    CaseNombre,
    Champ,
    Compteur,
    Etat,
    HeaderComponent,
    NgIcon,
    RouterLink,
    Saisie,
    Segments,
    TotalMacros,
    TranslatePipe,
  ],
  providers: [provideIcons({ phosphorTrash })],
  templateUrl: './objectifs.html',
})
export class ObjectifsNutrition implements OnInit {
  protected readonly activites: NiveauActivite[] = ['SEDENTAIRE', 'LEGER', 'MODERE', 'INTENSE'];
  protected readonly buts: OptionSegment[] = [
    { valeur: 'PERTE', cle: 'objectifs.but.PERTE' },
    { valeur: 'MAINTIEN', cle: 'objectifs.but.MAINTIEN' },
    { valeur: 'PRISE', cle: 'objectifs.but.PRISE' },
  ];
  protected readonly champs = ['kcal', ...MACROS_DETAILLEES] as const;
  protected readonly largeur = LARGEUR;
  protected readonly hauteur = HAUTEUR;

  protected readonly objectif = signal<Chargement<ObjectifNutrition>>(EN_ATTENTE);
  protected readonly manuel = signal<Partial<Record<keyof Macros, number | null>>>({});
  protected readonly envoi = signal(false);
  protected readonly pesees = signal<Pesee[]>([]);
  protected readonly poids = signal<number | null>(null);
  protected readonly olympus = signal<ImportOlympus | null>(null);
  protected readonly importation = signal(false);

  protected readonly recentes = computed(() =>
    this.pesees()
      .slice(-PESEES_VISIBLES)
      .reverse()
      .map(({ jour, poidsKg }) => ({
        jour,
        date: this.date(jour),
        poids: this.nombre(poidsKg, 1),
      })),
  );

  protected readonly courbe = computed(() => {
    const pesees = this.pesees();
    if (pesees.length < 2) return null;
    const temps = pesees.map(({ jour }) => Date.parse(jour));
    const poids = pesees.map(({ poidsKg }) => poidsKg);
    const [bas, haut] = [Math.min(...poids), Math.max(...poids)];
    const duree = temps.at(-1)! - temps[0] || 1;
    const x = (rang: number) => MARGE + ((temps[rang] - temps[0]) / duree) * (LARGEUR - 2 * MARGE);
    const y = (valeur: number) =>
      HAUTEUR - MARGE - ((valeur - bas) / (haut - bas || 1)) * (HAUTEUR - 2 * MARGE);
    const ecart = poids.at(-1)! - poids[0];
    return {
      trace: poids.map((valeur, rang) => `${rang ? 'L' : 'M'}${x(rang)} ${y(valeur)}`).join(' '),
      finX: x(poids.length - 1),
      finY: y(poids.at(-1)!),
      resume: this.i18n.t('pesees.evolution', {
        ecart: `${ecart > 0 ? '+' : ecart < 0 ? '−' : ''}${this.nombre(Math.abs(ecart), 1)}`,
        depuis: this.date(pesees[0].jour),
      }),
    };
  });

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    this.charger();
    this.lireLesPesees();
    this.api.getImportOlympus().subscribe({
      next: (etat) => this.olympus.set(etat),
      error: () => undefined,
    });
  }

  protected charger(): void {
    suivre(this.api.getObjectifNutrition(), this.objectif);
  }

  protected choisirLActivite(activite: string): void {
    this.definir({ activite: activite as NiveauActivite });
  }

  protected choisirLeBut(but: string | null): void {
    if (but) this.definir({ but: but as ButNutrition });
  }

  protected basculer(automatique: boolean): void {
    const objectif = this.objectif();
    if (objectif.etat !== 'pret') return;
    if (automatique) {
      this.definir({ automatique });
      return;
    }
    this.manuel.set({ ...(objectif.valeur.cible ?? objectif.valeur.conseil ?? {}) });
    this.objectif.set({ etat: 'pret', valeur: { ...objectif.valeur, automatique } });
  }

  protected saisir(champ: keyof Macros, valeur: number | null): void {
    this.manuel.update((manuel) => ({ ...manuel, [champ]: valeur }));
  }

  protected definir(changement: Partial<ObjectifNutrition>): void {
    const objectif = this.objectif();
    if (objectif.etat !== 'pret') return;
    const { activite, but, automatique } = { ...objectif.valeur, ...changement };
    const cible = Object.fromEntries(
      Object.entries(this.manuel()).filter(([, valeur]) => valeur !== null),
    );
    this.envoi.set(true);
    this.api
      .definirObjectifNutrition({ activite, but, automatique, ...(automatique ? {} : cible) })
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (valeur) => this.objectif.set({ etat: 'pret', valeur }),
        error: () => this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible')),
      });
  }

  protected peser(): void {
    const poidsKg = this.poids();
    if (!poidsKg) return;
    this.api.peser({ jour: jourIso(new Date()), poidsKg }).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('pesees.enregistree'));
        this.lireLesPesees();
        this.charger();
      },
      error: () => this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible')),
    });
  }

  protected retirerLaPesee(jour: string): void {
    this.api.supprimerPesee(jour).subscribe({
      next: () => this.lireLesPesees(),
      error: () => this.notifications.erreur(this.i18n.t('nutrition.enregistrementImpossible')),
    });
  }

  protected importer(pseudo: string, motDePasse: string): void {
    if (!pseudo.trim() || !motDePasse) return;
    this.importation.set(true);
    this.api
      .importerOlympus({ pseudo: pseudo.trim(), motDePasse })
      .pipe(finalize(() => this.importation.set(false)))
      .subscribe({
        next: (etat) => {
          this.olympus.set(etat);
          this.notifications.succes(this.i18n.t('nutrition.olympusRepris'));
          this.lireLesPesees();
        },
        error: () => this.notifications.erreur(this.i18n.t('olympus.echec')),
      });
  }

  protected nombre(valeur: number, decimales = 0): string {
    return nombreLisible(valeur, this.i18n.lang(), decimales);
  }

  private lireLesPesees(): void {
    const fin = jourIso(new Date());
    this.api.getPesees(decalerLeJour(fin, -FENETRE_JOURS), fin).subscribe({
      next: (pesees) => {
        this.pesees.set(pesees);
        this.poids.update((poids) => poids ?? pesees.at(-1)?.poidsKg ?? null);
      },
      error: () => undefined,
    });
  }

  private date(jour: string): string {
    const locale = this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
    return new Date(`${jour}T12:00:00`).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
    });
  }
}
