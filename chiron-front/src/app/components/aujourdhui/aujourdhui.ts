import { Component, DestroyRef, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPlus, phosphorSwap, phosphorX } from '@ng-icons/phosphor-icons/regular';
import { EMPTY, catchError, concatMap, from, tap } from 'rxjs';
import { ActiveSessionService } from '../../service/active-session.service';
import {
  ChironApi,
  MuscleRecuperation,
  NoctuaBriefing,
  NutritionStats,
  PropositionSeance,
  SanteResume,
  Semaine,
} from '../../service/chiron-api';
import { AuthService } from '../../service/auth.service';
import { CatalogueService } from '../../service/catalogue.service';
import { CompteService } from '../../service/compte.service';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { LancementSeanceService } from '../../service/lancement-seance.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { chaleursDeLaSeance, posePour } from '../../shared/statue';
import { dosageDe } from '../../shared/apercu';
import { auCalme } from '../../util/au-calme';
import { ilYA } from '../../util/dates';
import { MenuCompte } from '../shared/menu-compte/menu-compte';
import { Avatar } from '../ui/avatar/avatar';
import { Bouton } from '../ui/bouton/bouton';
import { Statue } from '../ui/statue/statue';
import { CarteMuscles } from './carte-muscles/carte-muscles';
import { CarteNutrition } from './carte-nutrition/carte-nutrition';
import { CarteRecuperation } from './carte-recuperation/carte-recuperation';
import { CarteSemaine } from './carte-semaine/carte-semaine';
import { ChoixDeSeance, ChoixSeance } from './choix-seance/choix-seance';

const FRAICHEUR_MS = 5 * 60 * 1000;
const JOURS_DE_NUTRITION = 7;
const LETTRES_MIN = 5;
const MUSCLES_CITES = 3;

const SEANCES_PREPAREES = 4;

@Component({
  selector: 'app-aujourdhui',
  imports: [
    Avatar,
    Bouton,
    CarteMuscles,
    CarteNutrition,
    CarteRecuperation,
    CarteSemaine,
    NgIcon,
    RouterLink,
    Statue,
    TranslatePipe,
  ],
  providers: [provideIcons({ phosphorPlus, phosphorSwap, phosphorX })],
  templateUrl: './aujourdhui.html',
  styleUrl: './aujourdhui.css',
})
export class Aujourdhui implements OnInit, OnDestroy {
  protected readonly semaine = signal<Chargement<Semaine>>(EN_ATTENTE);
  protected readonly propositions = signal<Chargement<PropositionSeance[]>>(EN_ATTENTE);
  protected readonly nutrition = signal<Chargement<NutritionStats>>(EN_ATTENTE);
  protected readonly sante = signal<Chargement<SanteResume>>(EN_ATTENTE);
  protected readonly brulees = computed(() => {
    const sante = this.sante();
    return sante.etat === 'pret' ? sante.valeur.caloriesTotales : null;
  });
  protected readonly recuperation = signal<Chargement<MuscleRecuperation[]>>(EN_ATTENTE);
  protected readonly briefings = signal<Chargement<NoctuaBriefing[]>>(EN_ATTENTE);
  private readonly maintenant = signal(new Date());

  protected readonly date = computed(() =>
    new Intl.DateTimeFormat(this.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(this.maintenant()),
  );

  protected readonly faitesAujourdhui = computed(() => {
    const semaine = this.semaine();
    if (semaine.etat !== 'pret') return [];
    const { jours, aujourdHui } = semaine.valeur;
    return jours.find((jour) => jour.date === aujourdHui)?.seances ?? [];
  });

  protected readonly suggestion = computed(() => {
    const propositions = this.propositions();
    if (propositions.etat !== 'pret') return null;
    return propositions.valeur.find((proposition) => proposition.suggeree) ?? null;
  });

  private readonly propositionEnCours = computed(() => {
    const propositions = this.propositions();
    if (propositions.etat !== 'pret') return null;
    const enCours = this.seanceEnCours.routineId();
    return propositions.valeur.find(({ id }) => String(id) === enCours) ?? null;
  });

  protected readonly situation = computed(() => {
    if (this.seanceEnCours.routineId() !== null) return 'enCours';
    const propositions = this.propositions().etat;
    if (this.semaine().etat === 'attente' || propositions === 'attente') return 'attente';
    if (this.faitesAujourdhui().length) return 'faite';
    if (propositions === 'echec') return 'echec';
    return this.suggestion() ? 'aFaire' : 'sansProgramme';
  });

  protected readonly titre = computed(() => {
    const sansTitre = this.i18n.t('seance.sansTitre');
    switch (this.situation()) {
      case 'enCours':
        return this.seanceEnCours.titre() || sansTitre;
      case 'faite':
        return this.faitesAujourdhui()
          .map((seance) => seance.titre || sansTitre)
          .join(' + ');
      case 'aFaire':
        return this.suggestion()?.titre || sansTitre;
      case 'echec':
        return this.i18n.t('today.echec');
      default:
        return this.i18n.t('today.sansProgramme');
    }
  });

  protected readonly lettresDuTitre = computed(() =>
    Math.max(
      LETTRES_MIN,
      ...this.titre()
        .split(/\s+/)
        .map((mot) => mot.length),
    ),
  );

  private readonly musclesDuJour = computed(() => {
    switch (this.situation()) {
      case 'faite':
        return this.faitesAujourdhui().flatMap((seance) => seance.muscles);
      case 'enCours':
        return this.propositionEnCours()?.muscles ?? [];
      default:
        return this.suggestion()?.muscles ?? [];
    }
  });

  protected readonly chaleurs = computed(() => chaleursDeLaSeance(this.musclesDuJour()));
  protected readonly pose = computed(() => posePour(this.chaleurs()));

  protected readonly legendeDeLaStatue = computed(() => {
    const muscles = [...new Set(this.musclesDuJour().map(({ muscle }) => muscle))]
      .slice(0, MUSCLES_CITES)
      .map((muscle) => this.i18n.t(`muscle.${muscle}`).toLocaleLowerCase(this.i18n.lang()));
    if (!muscles.length) return '';
    const liste = new Intl.ListFormat(this.i18n.lang(), { type: 'conjunction' }).format(muscles);
    return this.i18n.t('today.statue', { muscles: liste });
  });

  protected readonly details = computed<string[]>(() => {
    switch (this.situation()) {
      case 'enCours':
        return [this.debutDeSeance()];
      case 'faite':
        return [this.bilanDuJour()];
      case 'aFaire':
        return this.apercu(this.suggestion()!);
      case 'sansProgramme':
        return [this.i18n.t('today.sansProgramme.aide')];
      case 'echec':
        return [this.i18n.t('today.echec.aide')];
      default:
        return [];
    }
  });

  protected readonly programmeDuJour = computed(() => {
    if (this.situation() !== 'aFaire') return [];
    return this.suggestion()!.exercices.map((exercice) => ({
      nom: exercice.nom || this.i18n.t('today.exerciceSansNom'),
      dosage: dosageDe(exercice, this.i18n),
      charge: exercice.poidsMax > 0 ? this.decimal(exercice.poidsMax) : '',
    }));
  });

  protected readonly briefing = computed(() => {
    const briefings = this.briefings();
    if (this.situation() === 'attente' || briefings.etat !== 'pret') return null;
    return briefings.valeur[0] ?? null;
  });

  private chargeA = 0;
  private readonly auRetour = () => {
    if (!document.hidden && Date.now() - this.chargeA > FRAICHEUR_MS) this.recharger();
  };

  private preparees = false;

  constructor(
    private auth: AuthService,
    private catalogue: CatalogueService,
    protected readonly compte: CompteService,
    protected readonly lancement: LancementSeanceService,
    protected readonly seanceEnCours: ActiveSessionService,
    private chironApi: ChironApi,
    private destruction: DestroyRef,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.compte.charger();
    this.inviterAuProfil();
    this.recharger();
    document.addEventListener('visibilitychange', this.auRetour);
  }

  ngOnDestroy(): void {
    document.removeEventListener('visibilitychange', this.auRetour);
  }

  protected recharger(): void {
    this.chargeA = Date.now();
    this.maintenant.set(new Date());
    suivre(this.chironApi.getSemaine(), this.semaine);
    suivre(
      this.chironApi.getPropositions().pipe(tap((liste) => this.preparer(liste))),
      this.propositions,
    );
    suivre(this.chironApi.getStatsNutrition(JOURS_DE_NUTRITION), this.nutrition);
    suivre(this.chironApi.getSanteResume(), this.sante);
    suivre(this.chironApi.getRecuperation(), this.recuperation);
    suivre(this.chironApi.getNoctuaBriefings(), this.briefings);
  }

  protected ouvrirCompte(): void {
    this.dialogue.ouvrirFeuille(MenuCompte);
  }

  protected commencer(proposition: PropositionSeance): void {
    this.lancement.commencer(String(proposition.id));
  }

  protected choisirUneSeance(): void {
    const propositions = this.propositions();
    this.dialogue
      .ouvrirFeuille<
        ChoixDeSeance,
        PropositionSeance[]
      >(ChoixSeance, propositions.etat === 'pret' ? propositions.valeur : [])
      .closed.subscribe((choix) => {
        if (choix?.type === 'programme') this.lancement.commencer(choix.id);
        if (choix?.type === 'coach') this.lancement.commencerAvecLeCoach();
        if (choix?.type === 'nouveau') this.router.navigate(['/programme', 'new']);
      });
  }

  protected quandBriefing(briefing: NoctuaBriefing): string {
    return ilYA(briefing.createdAt, this.maintenant(), this.i18n.lang());
  }

  // WHY: lire les séances d'avance suffit à les garder en mémoire. On peut ensuite en commencer une
  // au sous-sol, sans réseau.
  private preparer(propositions: PropositionSeance[]): void {
    if (this.preparees || !propositions.length) return;
    this.preparees = true;
    const renoncer = auCalme(() => {
      this.catalogue.charger();
      const nom = this.auth.getUsername()!;
      from(propositions.slice(0, SEANCES_PREPAREES))
        .pipe(
          concatMap(({ id }) =>
            this.chironApi.getProgrammeById(nom, String(id)).pipe(catchError(() => EMPTY)),
          ),
        )
        .subscribe();
    });
    this.destruction.onDestroy(renoncer);
  }

  private inviterAuProfil(): void {
    this.chironApi.getProfileSetup().subscribe({
      next: (profil) => {
        if (!profil.isOnboarded) this.router.navigate(['/onboarding']);
      },
      error: () => undefined,
    });
  }

  private debutDeSeance(): string {
    const debut = this.seanceEnCours.startedAt();
    if (!debut) return '';
    const heure = new Intl.DateTimeFormat(this.locale(), { timeStyle: 'short' }).format(
      new Date(debut),
    );
    return this.i18n.t('today.commencee', { heure });
  }

  private apercu(proposition: PropositionSeance): string[] {
    const contenu = [
      this.i18n.pluriel('today.exercices', proposition.exercices.length),
      this.i18n.pluriel('today.series', proposition.nbSeries),
    ].join(', ');
    if (!proposition.derniereFois) return [contenu];
    const quand = ilYA(proposition.derniereFois, this.maintenant(), this.i18n.lang());
    return [contenu, this.i18n.t('today.derniereFois', { quand })];
  }

  private bilanDuJour(): string {
    const seances = this.faitesAujourdhui();
    const charge = seances.reduce((total, seance) => total + seance.tonnage, 0);
    const series = seances.reduce((total, seance) => total + seance.nbSeries, 0);
    const minutes = seances.reduce((total, seance) => total + (seance.dureeMin ?? 0), 0);
    const bilan = [
      this.i18n.pluriel('today.series', series),
      charge > 0 ? `${this.nombre(charge)} kg` : '',
      minutes > 0 ? `${minutes} min` : '',
    ]
      .filter(Boolean)
      .join(', ');
    return this.i18n.t('today.faite', { bilan });
  }

  private nombre(valeur: number): string {
    return this.decimal(Math.round(valeur));
  }

  private decimal(valeur: number): string {
    return valeur.toLocaleString(this.locale(), { maximumFractionDigits: 2 });
  }

  private locale(): string {
    return this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
  }
}
