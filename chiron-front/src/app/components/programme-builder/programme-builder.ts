import { HostListener, Component, OnInit, computed, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GardeUnBrouillon } from '../../security/brouillon.guard';
import { AuthService } from '../../service/auth.service';
import { CatalogueService } from '../../service/catalogue.service';
import { ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import {
  ExerciceForm,
  exerciceFormFromDto,
  exerciceFormToDto,
  pourUneAutreSeance,
} from '../../shared/exercise-forms';
import { musclesSollicites, sansBlocSolitaire } from '../../shared/seance-active';
import { chaleursDeLaSeance, posePour } from '../../shared/statue';
import { EditeurExercices } from '../shared/editeur-exercices/editeur-exercices';
import { HeaderComponent } from '../shared/header/header';
import { ReglagesRepos } from '../shared/reglages-repos/reglages-repos';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { Statue } from '../ui/statue/statue';

@Component({
  selector: 'app-programme-builder',
  imports: [Bouton, EditeurExercices, Etat, HeaderComponent, Statue, TranslatePipe],
  templateUrl: './programme-builder.html',
})
export class ProgrammeBuilder implements OnInit, GardeUnBrouillon {
  readonly id = input<string>();
  readonly asUser = input<string>();

  protected readonly etat = signal<'attente' | 'echec' | 'pret'>('pret');
  protected readonly titre = signal('');
  protected readonly exercices = signal<ExerciceForm[]>([]);
  protected readonly enregistrement = signal(false);

  private readonly proprietaire = signal<string | null>(null);
  private readonly enBase = signal('');

  protected readonly athlete = computed(() => {
    const nom = this.asUser() ?? this.proprietaire();
    return nom && nom !== this.auth.getUsername() ? nom : null;
  });
  protected readonly modifie = computed(() => this.empreinte() !== this.enBase());
  protected readonly chaleurs = computed(() =>
    chaleursDeLaSeance(musclesSollicites(this.exercices(), this.catalogue.parId())),
  );
  protected readonly pose = computed(() => posePour(this.chaleurs()));
  protected readonly resume = computed(() => {
    const series = this.exercices().reduce((total, exercice) => total + exercice.series.length, 0);
    return [
      this.i18n.pluriel('today.exercices', this.exercices().length),
      this.i18n.pluriel('today.series', series),
    ].join(', ');
  });

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private catalogue: CatalogueService,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.enBase.set(this.empreinte());
    if (this.id()) this.lire();
  }

  protected reglerLeRepos(): void {
    this.dialogue.ouvrirFeuille(ReglagesRepos);
  }

  peutQuitter(): boolean | Promise<boolean> {
    if (!this.modifie()) return true;
    return this.dialogue.confirmer({
      titre: this.i18n.t('brouillon.titre'),
      message: this.i18n.t('brouillon.message'),
      action: this.i18n.t('brouillon.action'),
      danger: true,
    });
  }

  @HostListener('window:beforeunload', ['$event'])
  protected prevenir(evenement: BeforeUnloadEvent): void {
    if (this.modifie()) evenement.preventDefault();
  }

  protected lire(): void {
    this.etat.set('attente');
    this.api.getProgrammeById(this.auth.getUsername()!, this.id()!).subscribe({
      next: (programme) => {
        this.titre.set(programme.titre ?? '');
        this.proprietaire.set(programme.utilisateur?.username ?? null);
        this.exercices.set(sansBlocSolitaire((programme.exercices ?? []).map(exerciceFormFromDto)));
        this.enBase.set(this.empreinte());
        this.etat.set('pret');
      },
      error: () => this.etat.set('echec'),
    });
  }

  protected enregistrer(): void {
    const programme = {
      id: this.id() ? Number(this.id()) : null,
      titre: this.titre().trim() || this.i18n.t('builder.defaultTitle'),
      weekNumber: 0,
      historique: false,
      exercices: this.exercices().map((exercice) => {
        const { series, ...reste } = exerciceFormToDto(exercice);
        return { ...reste, series: series.map(pourUneAutreSeance) };
      }),
    };
    this.enregistrement.set(true);
    this.api
      .sauvegarderProgramme(this.auth.getUsername()!, programme, this.athlete() ?? undefined)
      .subscribe({
        next: () => {
          this.enBase.set(this.empreinte());
          this.notifications.succes(this.i18n.t('builder.saved'));
          this.router.navigate(this.athlete() ? ['/profile', this.athlete()] : ['/programme']);
        },
        error: () => {
          this.enregistrement.set(false);
          this.notifications.erreur(this.i18n.t('builder.saveError'));
        },
      });
  }

  private empreinte(): string {
    return JSON.stringify([this.titre(), this.exercices()]);
  }
}
