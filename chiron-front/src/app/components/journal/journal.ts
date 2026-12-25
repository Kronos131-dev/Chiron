import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCaretLeft,
  phosphorCaretRight,
  phosphorTrash,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../service/catalogue.service';
import { DialogueService } from '../../service/dialogue.service';
import { EnvoisService, SeanceAEnvoyer } from '../../service/envois.service';
import { ChironApi, JournalDuMois, SanteActiviteDto } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { imageDuMuscle } from '../../shared/catalogue';
import {
  JourCalendrier,
  SeanceJournal,
  activitesParSeance,
  estUnMois,
  joursDuMois,
  lireSeance,
  moisDe,
  moisDecale,
} from '../../shared/journal';
import { musclesSollicites } from '../../shared/seance-active';
import { Chargement, EN_ATTENTE } from '../../util/chargement';
import { jourIso } from '../../util/dates';
import { dureeComptee } from '../../util/duration';
import { couleurDuMetal } from '../../util/incandescence';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';

const JOURS_D_ACTIVITES = 400;
const LUNDI = new Date(2024, 0, 1);

@Component({
  selector: 'app-journal',
  imports: [Bouton, Etat, HeaderComponent, NgIcon, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCaretLeft, phosphorCaretRight, phosphorTrash })],
  templateUrl: './journal.html',
})
export class Journal implements OnInit {
  readonly mois = input<string>();

  protected readonly journal = signal<Chargement<JournalDuMois>>(EN_ATTENTE);
  protected readonly moisIllisible = signal(false);
  private lecture?: Subscription;
  private readonly activites = signal<ReadonlyMap<number, SanteActiviteDto>>(new Map());

  private readonly recu = computed(() => {
    const journal = this.journal();
    return journal.etat === 'pret' ? journal.valeur : null;
  });
  private readonly moisDemande = computed(() => {
    const mois = this.mois();
    return estUnMois(mois) ? mois : undefined;
  });
  protected readonly premierMois = computed(() => this.recu()?.premierMois ?? null);
  protected readonly moisAffiche = computed(
    () => this.moisDemande() ?? this.recu()?.mois ?? moisDe(new Date()),
  );
  protected readonly enRoute = computed(() => this.recu()?.mois !== this.moisAffiche());
  protected readonly duMois = computed<SeanceJournal[]>(() =>
    this.enRoute() ? [] : this.recu()!.seances.map(lireSeance),
  );
  protected readonly jours = computed(() => joursDuMois(this.moisAffiche(), this.duMois()));
  protected readonly nomDuMois = computed(() => {
    const [annee, numero] = this.moisAffiche().split('-').map(Number);
    return new Intl.DateTimeFormat(this.i18n.lang(), { month: 'long', year: 'numeric' }).format(
      new Date(annee, numero - 1, 1),
    );
  });
  protected readonly initiales = computed(() => {
    const format = new Intl.DateTimeFormat(this.i18n.lang(), { weekday: 'narrow' });
    return Array.from({ length: 7 }, (_, rang) =>
      format.format(new Date(LUNDI.getFullYear(), LUNDI.getMonth(), LUNDI.getDate() + rang)),
    );
  });
  protected readonly aUnAvant = computed(
    () => (this.premierMois() ?? moisDe(new Date())) < this.moisAffiche(),
  );
  protected readonly aUnApres = computed(() => this.moisAffiche() < moisDe(new Date()));
  protected readonly totaux = computed(() => {
    const seances = this.duMois();
    const kilos = seances.reduce((total, { tonnage }) => total + tonnage, 0);
    const minutes = seances.reduce((total, seance) => total + (seance.duree?.minutes ?? 0), 0);
    const estimee = seances.some(({ duree }) => duree?.estimee);
    return [
      {
        cle: seances.length > 1 ? 'journal.seances' : 'journal.seance',
        valeur: this.enRoute() ? '–' : String(seances.length),
      },
      ...(kilos ? [{ cle: 'execution.kilos', valeur: this.nombre(kilos) }] : []),
      ...(minutes ? [{ cle: 'journal.duration', valeur: dureeComptee({ minutes, estimee }) }] : []),
    ];
  });
  protected readonly lignes = computed(() =>
    this.duMois().map((seance) => ({
      ...seance,
      semaine: this.jourDeSemaine(seance.quand),
      details: this.details(seance),
      coeur: this.coeur(seance.id),
      image: imageDuMuscle(
        musclesSollicites(seance.exercices, this.catalogue.parId())[0]?.muscle ?? null,
      ),
    })),
  );
  protected readonly aujourdhui = jourIso(new Date());

  constructor(
    protected readonly envois: EnvoisService,
    private dialogue: DialogueService,
    private api: ChironApi,
    private catalogue: CatalogueService,
    private i18n: I18nService,
    private router: Router,
    private fin: DestroyRef,
  ) {
    effect(() => {
      this.moisDemande();
      untracked(() => this.charger());
    });
    fin.onDestroy(() => this.lecture?.unsubscribe());
  }

  ngOnInit(): void {
    this.envois.arrivee$.pipe(takeUntilDestroyed(this.fin)).subscribe(() => {
      this.charger();
      this.chargerLesActivites();
    });
    this.catalogue.charger();
    this.chargerLesActivites();
  }

  protected charger(): void {
    this.lecture?.unsubscribe();
    this.moisIllisible.set(false);
    this.lecture = this.api.getJournalDuMois(this.moisDemande()).subscribe({
      next: (valeur) => this.journal.set({ etat: 'pret', valeur }),
      error: () => {
        if (this.journal().etat !== 'pret') this.journal.set({ etat: 'echec' });
        this.moisIllisible.set(true);
      },
    });
  }

  private chargerLesActivites(): void {
    this.api.getActivites(JOURS_D_ACTIVITES, 'CHIRON_MUSCU').subscribe({
      next: (activites) => this.activites.set(activitesParSeance(activites)),
      error: () => undefined,
    });
  }

  protected quand({ startTime }: SeanceAEnvoyer): string {
    return new Intl.DateTimeFormat(this.i18n.lang(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(startTime));
  }

  protected async supprimerLEnvoi(seance: SeanceAEnvoyer): Promise<void> {
    const supprimer = await this.dialogue.confirmer({
      titre: this.i18n.t('envoi.confirmer.titre'),
      message: this.i18n.t('envoi.confirmer.message'),
      action: this.i18n.t('envoi.confirmer.action'),
      danger: true,
    });
    if (supprimer) this.envois.oublier(seance);
  }

  protected tourner(ecart: number): void {
    this.allerAuMois(moisDecale(this.moisAffiche(), ecart));
  }

  protected allerAuMois(mois: string | null): void {
    this.router.navigate([], { queryParams: { mois }, replaceUrl: true });
  }

  protected montrer({ seances }: JourCalendrier): void {
    const ligne = document.getElementById(`seance-${seances.at(-1)?.id}`);
    ligne?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    ligne?.focus({ preventScroll: true });
  }

  protected decrire({ iso, seances }: JourCalendrier): string {
    const [annee, mois, jour] = iso.split('-').map(Number);
    const date = new Intl.DateTimeFormat(this.i18n.lang(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(annee, mois - 1, jour));
    const titres = seances.map(({ titre }) => titre || this.i18n.t('seance.sansTitre'));
    return `${date} : ${titres.join(' + ')}`;
  }

  protected metal({ chaleur }: JourCalendrier): string {
    const teinte = (part: number) => `rgb(${couleurDuMetal(part).join(' ')})`;
    return `radial-gradient(circle at 38% 30%, ${teinte(chaleur)}, ${teinte(chaleur * 0.72)})`;
  }

  private jourDeSemaine(date: Date): string {
    return new Intl.DateTimeFormat(this.i18n.lang(), { weekday: 'short' }).format(date);
  }

  private details({ tonnage, series, duree }: SeanceJournal): string {
    return [
      tonnage ? `${this.nombre(tonnage)}\u00a0kg` : '',
      this.i18n.pluriel('today.series', series),
      duree?.minutes ? dureeComptee(duree) : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  private coeur(id: number): string {
    const activite = this.activites().get(id);
    if (!activite) return '';
    if (!activite.fcMoyenne && !activite.calories) {
      return activite.enrichissementEnCours ? this.i18n.t('journal.activite.syncing') : '';
    }
    return [
      activite.fcMoyenne ? `${Math.round(activite.fcMoyenne)}\u00a0bpm` : '',
      activite.calories
        ? `${activite.caloriesEstimees ? '≈\u00a0' : ''}${activite.calories}\u00a0kcal`
        : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  private nombre(valeur: number): string {
    return Math.round(valeur).toLocaleString(this.i18n.lang());
  }
}
