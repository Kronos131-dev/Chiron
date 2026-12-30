import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  effect,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowLeft,
  phosphorListChecks,
  phosphorMapPin,
  phosphorPlay,
  phosphorPlus,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { CarteSeance } from '../../partage/carte';
import { GardeUnBrouillon } from '../../security/brouillon.guard';
import { ActiveSessionService } from '../../service/active-session.service';
import { ExerciceDefinitionDto } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { EcranAllumeService } from '../../service/ecran-allume.service';
import { I18nService } from '../../service/i18n.service';
import { NavigationService } from '../../service/navigation.service';
import { NotificationService } from '../../service/notification.service';
import { PartageSeance } from '../../service/partage-seance';
import { ReposService } from '../../service/repos.service';
import { SuiviSeanceService } from '../../service/suivi-seance.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { ExerciceForm } from '../../shared/exercise-forms';
import { estFini, seriesFaites } from '../../shared/seance-active';
import { chronometre } from '../../util/duration';
import { couleurDuMetal } from '../../util/incandescence';
import { ChoixSalle, SalleRetenue } from '../salles/choix-salle/choix-salle';
import { ExercisePickerComponent } from '../shared/exercise-picker/exercise-picker';
import { PartageCarte } from '../shared/partage-carte/partage-carte';
import { ReglagesRepos } from '../shared/reglages-repos/reglages-repos';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { CommandeSeance } from './commande-vocale/commande-seance';
import { AutreExercice, CommandeVocale } from './commande-vocale/commande-vocale';
import { ExerciceActif } from './exercice-actif/exercice-actif';
import { FinSeance } from './fin-seance/fin-seance';
import { FeuilleAjout } from './ajout/feuille-ajout';
import { ChoixDAjout, MoyensDAjout } from './ajout/moyens-d-ajout';
import { ChoixMachine, MachineAReconnaitre, PhotoMachine } from './photo-machine/photo-machine';
import { ChoixDuPlan, FeuillePlan } from './plan-seance/feuille-plan';
import { PlanSeance } from './plan-seance/plan-seance';
import { SeanceConsultee } from './seance-consultee/seance-consultee';
import { SeanceEnCours, SeanceTerminee } from './seance-en-cours';

const SECONDE_MS = 1000;
const CHALEUR_DU_REPOS = 0.82;

@Component({
  selector: 'app-session',
  imports: [
    Bouton,
    Etat,
    ExerciceActif,
    ExercisePickerComponent,
    FinSeance,
    MoyensDAjout,
    NgIcon,
    PartageCarte,
    PlanSeance,
    SeanceConsultee,
    TranslatePipe,
  ],
  providers: [
    SeanceEnCours,
    CommandeSeance,
    provideIcons({
      phosphorArrowLeft,
      phosphorListChecks,
      phosphorMapPin,
      phosphorPlay,
      phosphorPlus,
      phosphorX,
    }),
  ],
  templateUrl: './session.html',
})
export class Session implements OnInit, OnDestroy, GardeUnBrouillon {
  readonly id = input<string>();
  readonly from = input<string>();
  readonly external = input<string>();
  readonly demandeInteractive = input<string | undefined>(undefined, { alias: 'interactive' });

  private readonly lecture = viewChild(SeanceConsultee);
  protected readonly consultee = computed(
    () => this.from() === 'journal' || this.external() === 'true',
  );
  protected readonly etat = signal<'attente' | 'echec' | 'pret'>('attente');
  protected readonly enFin = signal(false);
  protected readonly selecteurOuvert = signal(false);
  protected readonly ajoutes = signal<ExerciceForm[]>([]);
  protected readonly aRemplacer = signal<ExerciceForm | null>(null);
  protected readonly dicteARemplacer = signal<AutreExercice | null>(null);
  protected readonly carteAPartager = signal<CarteSeance | null>(null);

  private readonly dicteeOuverte = signal(false);
  private laisserSEteindre?: () => void;
  private cesserLeSuivi?: () => void;
  private readonly maintenant = signal(Date.now());
  private readonly minuterie = setInterval(() => this.maintenant.set(Date.now()), SECONDE_MS);

  protected readonly temps = computed(() => {
    const debut = this.seance.debut();
    if (!debut) return '';
    return chronometre((this.maintenant() - new Date(debut).getTime()) / SECONDE_MS);
  });
  protected readonly rangActif = computed(() => {
    const courant = this.seance.courant();
    const rang = courant?.series.findIndex(({ id }) => id === this.seance.serieActive()) ?? -1;
    return rang + 1;
  });
  protected readonly validable = computed(() => {
    const courant = this.seance.courant();
    const serie = courant?.series.find(({ id }) => id === this.seance.serieActive());
    return !!serie && (!!courant?.cardioType || !!serie.reps);
  });
  protected readonly tempsDeRepos = computed(() =>
    chronometre(Math.ceil(this.repos.restant())).replace(/^0/, ''),
  );
  protected readonly metal = computed(() => {
    const [rouge, vert, bleu] = couleurDuMetal(this.repos.part() * CHALEUR_DU_REPOS);
    return `rgb(${rouge} ${vert} ${bleu})`;
  });
  protected readonly estFini = estFini;

  constructor(
    protected readonly seance: SeanceEnCours,
    protected readonly repos: ReposService,
    private commande: CommandeSeance,
    private memoire: ActiveSessionService,
    private router: Router,
    private navigation: NavigationService,
    private dialogue: DialogueService,
    private notifications: NotificationService,
    private annonce: LiveAnnouncer,
    private partage: PartageSeance,
    private i18n: I18nService,
    private ecran: EcranAllumeService,
    private suivi: SuiviSeanceService,
  ) {
    effect(() => {
      if (this.consultee()) return;
      this.suivi.affiche.set(this.seance.rang() < 0 ? null : this.seance.rang() + 1);
      this.suivi.salleId.set(this.seance.salleId());
    });
    effect(() => this.suivreLesOrdres());
  }

  ngOnInit(): void {
    if (this.consultee()) return;
    this.laisserSEteindre = this.ecran.tenir();
    this.ouvrir();
  }

  ngOnDestroy(): void {
    clearInterval(this.minuterie);
    this.laisserSEteindre?.();
    this.cesserLeSuivi?.();
    this.commande.suspendre();
    this.garder();
  }

  peutQuitter(): boolean | Promise<boolean> {
    return this.lecture()?.peutQuitter() ?? true;
  }

  @HostListener('window:pagehide')
  @HostListener('document:visibilitychange')
  protected garder(): void {
    if (this.memoire.hasActiveSession()) this.seance.garder();
  }

  protected ouvrir(): void {
    this.etat.set('attente');
    this.seance.ouvrir(this.id() ?? null, this.demandeInteractive() === 'true').subscribe({
      next: () => {
        this.etat.set('pret');
        this.cesserLeSuivi ??= this.suivi.suivre();
      },
      error: () => this.etat.set('echec'),
    });
  }

  protected part(exercice: ExerciceForm): number {
    if (!exercice.series.length) return 0;
    return (seriesFaites(exercice) / exercice.series.length) * 100;
  }

  protected valider(): void {
    if (this.seance.valider()) this.annonce.announce(this.i18n.t('execution.recordBattu'));
  }

  protected allerAuSuivant(): void {
    const suivant = this.seance.suivant();
    if (suivant) this.seance.aller(suivant.id);
    window.scrollTo?.({ top: 0 });
  }

  protected quitter(): void {
    this.navigation.revenir();
  }

  protected rentrer(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  protected ouvrirLePlan(): void {
    this.dialogue.ouvrirFeuille<ChoixDuPlan>(FeuillePlan, this.seance).closed.subscribe((choix) => {
      if (choix?.type === 'terminer') this.terminer();
      if (choix?.type === 'ajouter') this.ouvrirLeSelecteur();
      if (choix?.type === 'repos') this.reglerLeRepos();
      if (choix?.type === 'abandonner') void this.abandonner();
    });
  }

  protected choisirLaSalle(): void {
    this.dialogue
      .ouvrirFeuille<SalleRetenue>(ChoixSalle, { id: this.seance.salleId() })
      .closed.subscribe((choix) => {
        if (choix) this.seance.choisirLaSalle(choix.id);
      });
  }

  protected reglerLeRepos(): void {
    const id = this.seance.courant()?.id;
    this.dialogue.ouvrirFeuille(
      ReglagesRepos,
      id === undefined ? undefined : { liste: this.seance, id },
    );
  }

  protected terminer(): void {
    this.enFin.set(true);
    window.scrollTo?.({ top: 0 });
  }

  protected ouvrirLeSelecteur(aRemplacer: ExerciceForm | null = null): void {
    this.ajoutes.set([]);
    this.aRemplacer.set(aRemplacer);
    this.selecteurOuvert.set(true);
  }

  protected ouvrirLAjout(): void {
    this.dialogue.ouvrirFeuille<ChoixDAjout>(FeuilleAjout).closed.subscribe((choix) => {
      if (choix) this.ajouterPar(choix);
    });
  }

  protected ajouterPar(choix: ChoixDAjout): void {
    if (choix.type === 'voix') this.dicter();
    if (choix.type === 'liste') this.ouvrirLeSelecteur();
    if (choix.type === 'photo') this.reconnaitreLaMachine(choix.fichier);
  }

  private reconnaitreLaMachine(fichier: File): void {
    const machine: MachineAReconnaitre = { fichier, salleId: this.seance.salleId() };
    this.dialogue.ouvrirFeuille<ChoixMachine>(PhotoMachine, machine).closed.subscribe((choix) => {
      if (choix?.type === 'exercice') this.commande.ajouterEnProchain(choix.id);
      if (choix?.type === 'liste') this.ouvrirLeSelecteur();
    });
  }

  // WHY: une proposition dictée affiche des numéros d'exercice. Un ordre appliqué dessous les décalerait :
  // il attend que la feuille se ferme.
  private suivreLesOrdres(): void {
    const [ordre] = this.suivi.ordres();
    const occupee = this.dicteeOuverte() || !!this.dicteARemplacer() || this.enFin();
    if (!ordre || occupee || this.etat() !== 'pret' || !this.commande.catalogueLu()) return;
    untracked(() => this.commande.suivreLOrdre(ordre));
  }

  protected dicter(): void {
    void this.commande.ecouter();
    this.ouvrirLaDictee();
  }

  private ouvrirLaDictee(): void {
    this.dicteeOuverte.set(true);
    this.dialogue
      .ouvrirFeuille<AutreExercice>(CommandeVocale, this.commande)
      .closed.subscribe((autre) => {
        this.commande.suspendre();
        if (autre) this.dicteARemplacer.set(autre);
        this.dicteeOuverte.set(false);
        if (!autre) return;
        this.selecteurOuvert.set(true);
      });
  }

  protected ajouter(definition: ExerciceDefinitionDto | null): void {
    const dicte = this.dicteARemplacer();
    if (dicte) {
      this.commande.changer(dicte.action, definition);
      this.fermerLeSelecteur();
      return;
    }
    const remplace = this.aRemplacer();
    const exercice = this.seance.ajouter(definition, remplace?.id);
    if (remplace || !definition) this.fermerLeSelecteur();
    else this.ajoutes.update((liste) => [...liste, exercice]);
  }

  protected retirerLAjout(exercice: ExerciceForm): void {
    this.seance.retirer(exercice.id);
    this.ajoutes.update((liste) => liste.filter(({ id }) => id !== exercice.id));
  }

  protected fermerLeSelecteur(): void {
    this.selecteurOuvert.set(false);
    this.aRemplacer.set(null);
    if (!this.dicteARemplacer()) return;
    this.dicteARemplacer.set(null);
    this.ouvrirLaDictee();
  }

  protected lancer(mode: 'wod' | 'course'): void {
    this.seance.garder();
    this.router.navigate(['/session', this.memoire.routineId(), mode, this.seance.courant()!.id]);
  }

  protected partager(bilan: SeanceTerminee): void {
    this.partage.preparer(bilan).subscribe({
      next: (carte) => this.carteAPartager.set(carte),
      error: () => this.notifications.erreur(this.i18n.t('share.error')),
    });
  }

  private async abandonner(): Promise<void> {
    const abandon = await this.dialogue.confirmer({
      titre: this.i18n.t('seance.abandonner.titre'),
      message: this.i18n.t('seance.abandonner.message'),
      action: this.i18n.t('seance.abandonner.action'),
      danger: true,
    });
    if (!abandon) return;
    this.repos.arreter();
    this.memoire.clear();
    this.rentrer();
  }
}
