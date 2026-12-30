import { Component, DestroyRef, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPlus, phosphorSwap, phosphorX } from '@ng-icons/phosphor-icons/regular';
import { ActiveSessionService } from '../../service/active-session.service';
import {
  ChironApi,
  MuscleRecuperation,
  NutritionStats,
  PropositionSeance,
  SanteResume,
  Semaine,
} from '../../service/chiron-api';
import { CompteService } from '../../service/compte.service';
import { AuthService } from '../../service/auth.service';
import { DialogueService } from '../../service/dialogue.service';
import { EnvoisService } from '../../service/envois.service';
import { I18nService } from '../../service/i18n.service';
import { LancementSeanceService } from '../../service/lancement-seance.service';
import { NotificationService } from '../../service/notification.service';
import { NouveautesService } from '../../service/nouveautes.service';
import { ProvisionsService } from '../../service/provisions.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { chaleursDeLaSeance, posePour } from '../../shared/statue';
import { auCalme } from '../../util/au-calme';
import { ilYA } from '../../util/dates';
import { ApercuSeance } from '../shared/apercu-seance/apercu-seance';
import { BandeauAppli } from '../shared/bandeau-appli/bandeau-appli';
import { MenuCompte } from '../shared/menu-compte/menu-compte';
import { Avatar } from '../ui/avatar/avatar';
import { Bouton } from '../ui/bouton/bouton';
import { Statue } from '../ui/statue/statue';
import { CarteMuscles } from './carte-muscles/carte-muscles';
import { CarteNutrition } from './carte-nutrition/carte-nutrition';
import { CarteRecuperation } from './carte-recuperation/carte-recuperation';
import { CarteSemaine } from './carte-semaine/carte-semaine';
import { ChoixDeSeance, ChoixSeance, SeancesAuChoix } from './choix-seance/choix-seance';

const FRAICHEUR_MS = 5 * 60 * 1000;
const JOURS_DE_NUTRITION = 7;
const LETTRES_MIN = 5;
const MUSCLES_CITES = 3;

@Component({
  selector: 'app-aujourdhui',
  imports: [
    ApercuSeance,
    Avatar,
    BandeauAppli,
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
  private readonly preparations = signal<Chargement<PropositionSeance[]>>(EN_ATTENTE);
  protected readonly nutrition = signal<Chargement<NutritionStats>>(EN_ATTENTE);
  protected readonly sante = signal<Chargement<SanteResume>>(EN_ATTENTE);
  protected readonly brulees = computed(() => {
    const sante = this.sante();
    return sante.etat === 'pret' ? sante.valeur.caloriesTotales : null;
  });
  protected readonly recuperation = signal<Chargement<MuscleRecuperation[]>>(EN_ATTENTE);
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

  private readonly preparees = computed(() => {
    const preparations = this.preparations();
    if (preparations.etat !== 'pret') return [];
    const dejaFaites = new Set(this.envois.seancesEnAttente().map(({ modeleId }) => modeleId));
    return preparations.valeur.filter(({ id }) => !dejaFaites.has(id));
  });

  protected readonly suggestion = computed(() => {
    const [preparee] = this.preparees();
    if (preparee) return preparee;
    const propositions = this.propositions();
    if (propositions.etat !== 'pret') return null;
    return propositions.valeur.find((proposition) => proposition.suggeree) ?? null;
  });

  private readonly propositionEnCours = computed(() => {
    const propositions = this.propositions();
    const programmes = propositions.etat === 'pret' ? propositions.valeur : [];
    const enCours = this.seanceEnCours.routineId();
    return [...this.preparees(), ...programmes].find(({ id }) => String(id) === enCours) ?? null;
  });

  protected readonly situation = computed(() => {
    if (this.seanceEnCours.routineId() !== null) return 'enCours';
    const propositions = this.propositions().etat;
    const enAttente = [this.semaine().etat, this.preparations().etat, propositions];
    if (enAttente.includes('attente')) return 'attente';
    if (this.faitesAujourdhui().length) return 'faite';
    if (this.preparees().length) return 'aFaire';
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
        return [this.bilanDuJour(), ...this.prochainePreparee()];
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
    return this.situation() === 'aFaire' ? this.suggestion()!.exercices : [];
  });

  private chargeA = 0;
  // WHY: on revient souvent de l'assistant une minute après lui avoir demandé une séance. Elle doit
  // être là, sans attendre que le reste de l'accueil ait vieilli.
  private readonly auRetour = () => {
    if (document.hidden) return;
    if (Date.now() - this.chargeA > FRAICHEUR_MS) this.recharger();
    else this.chargerLesPreparees();
  };

  constructor(
    protected readonly compte: CompteService,
    protected readonly lancement: LancementSeanceService,
    protected readonly seanceEnCours: ActiveSessionService,
    private auth: AuthService,
    private chironApi: ChironApi,
    private destruction: DestroyRef,
    private dialogue: DialogueService,
    private envois: EnvoisService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private nouveautes: NouveautesService,
    private provisions: ProvisionsService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.compte.charger();
    this.inviterAuProfil();
    this.recharger();
    this.destruction.onDestroy(auCalme(() => void this.provisions.completer()));
    document.addEventListener('visibilitychange', this.auRetour);
  }

  ngOnDestroy(): void {
    document.removeEventListener('visibilitychange', this.auRetour);
  }

  protected recharger(): void {
    this.chargeA = Date.now();
    this.maintenant.set(new Date());
    suivre(this.chironApi.getSemaine(), this.semaine);
    suivre(this.chironApi.getPropositions(), this.propositions);
    this.chargerLesPreparees();
    suivre(this.chironApi.getStatsNutrition(JOURS_DE_NUTRITION), this.nutrition);
    suivre(this.chironApi.getSanteResume(), this.sante);
    suivre(this.chironApi.getRecuperation(), this.recuperation);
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
      .ouvrirFeuille<ChoixDeSeance, SeancesAuChoix>(ChoixSeance, {
        preparees: this.preparees(),
        programmes: propositions.etat === 'pret' ? propositions.valeur : [],
      })
      .closed.subscribe((choix) => {
        if (choix?.type === 'programme') this.lancement.commencer(choix.id);
        if (choix?.type === 'retirer') void this.retirer(choix.seance);
        if (choix?.type === 'coach') this.lancement.commencerAvecLeCoach();
        if (choix?.type === 'nouveau') this.router.navigate(['/programme', 'new']);
      });
  }

  private chargerLesPreparees(): void {
    suivre(this.chironApi.getSeancesPreparees(), this.preparations);
  }

  private async retirer(preparee: PropositionSeance): Promise<void> {
    const titre = preparee.titre || this.i18n.t('seance.sansTitre');
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('preparee.retirer.titre', { titre }),
      message: this.i18n.t('preparee.retirer.message'),
      action: this.i18n.t('preparee.retirer.action'),
      danger: true,
    });
    if (!accord) return;
    this.chironApi.deleteProgramme(preparee.id, this.auth.getUsername()!).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('preparee.retiree'));
        this.chargerLesPreparees();
      },
      error: () => this.notifications.erreur(this.i18n.t('preparee.retirer.echec')),
    });
  }

  private prochainePreparee(): string[] {
    const [preparee] = this.preparees();
    if (!preparee) return [];
    const titre = preparee.titre || this.i18n.t('seance.sansTitre');
    return [this.i18n.t('preparee.prete', { titre })];
  }

  private inviterAuProfil(): void {
    this.chironApi.getProfileSetup().subscribe({
      next: (profil) => {
        if (profil.isOnboarded) void this.nouveautes.montrer();
        else this.router.navigate(['/onboarding']);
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
    if (this.preparees().includes(proposition)) return [contenu, this.i18n.t('preparee.uneFois')];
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
