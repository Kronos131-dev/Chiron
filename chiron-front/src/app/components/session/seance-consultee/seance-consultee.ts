import { Component, OnDestroy, OnInit, computed, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorMapPin,
  phosphorPencilSimple,
  phosphorShareNetwork,
  phosphorTrash,
} from '@ng-icons/phosphor-icons/regular';
import { CarteSeance } from '../../../partage/carte';
import { GardeUnBrouillon } from '../../../security/brouillon.guard';
import { AuthService } from '../../../service/auth.service';
import { CatalogueService } from '../../../service/catalogue.service';
import {
  ChironApi,
  CourseTraceDto,
  ExerciceCatalogue,
  SanteActiviteDto,
  SerieEnregistree,
} from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { ExamenService } from '../../../service/examen.service';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { PartageSeance } from '../../../service/partage-seance';
import { intercepterRetourNatif } from '../../../service/plateforme';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  ExerciceForm,
  SerieForm,
  exerciceFormFromDto,
  exerciceFormToDto,
} from '../../../shared/exercise-forms';
import { musclesSollicites, suitLePrecedent } from '../../../shared/seance-active';
import { clesDeLaFaconDeNoter, tonnage } from '../../../shared/soulevement';
import { chaleursDeLaSeance, posePour } from '../../../shared/statue';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { DureeSeance, dureeComptee } from '../../../util/duration';
import { ChoixSalle, SalleRetenue } from '../../salles/choix-salle/choix-salle';
import { EditeurExercices } from '../../shared/editeur-exercices/editeur-exercices';
import { HeaderComponent } from '../../shared/header/header';
import { VignetteExercice } from '../../shared/vignette-exercice/vignette-exercice';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Etat } from '../../ui/etat/etat';
import { Statue } from '../../ui/statue/statue';
import { ActiviteMontre } from '../activite-montre/activite-montre';
import { BoutonVideo } from '../bouton-video/bouton-video';
import { TraceCourse } from '../trace-course/trace-course';
import { DonneesVideoSerie, VideoSerie } from '../video-serie/video-serie';

interface SeanceLue {
  id: number;
  titre: string | null;
  note: string | null;
  weekNumber: number;
  startTime: string | null;
  endTime: string | null;
  exercices: any[] | null;
  duree?: DureeSeance | null;
  salleId?: number | null;
}

interface Brouillon {
  titre: string;
  note: string;
}

const JOURS_D_ACTIVITES = 400;

@Component({
  selector: 'app-seance-consultee',
  imports: [
    ActiviteMontre,
    Bouton,
    BoutonVideo,
    Champ,
    EditeurExercices,
    Etat,
    HeaderComponent,
    NgIcon,
    Saisie,
    Statue,
    TraceCourse,
    TranslatePipe,
    VignetteExercice,
  ],
  providers: [
    provideIcons({ phosphorMapPin, phosphorPencilSimple, phosphorShareNetwork, phosphorTrash }),
  ],
  templateUrl: './seance-consultee.html',
  host: { class: 'block' },
})
export class SeanceConsultee implements OnInit, OnDestroy, GardeUnBrouillon {
  readonly id = input.required<string>();
  readonly externe = input(false);
  readonly partager = output<CarteSeance>();

  protected readonly seance = signal<Chargement<SeanceLue>>(EN_ATTENTE);
  protected readonly activite = signal<SanteActiviteDto | null>(null);
  protected readonly brouillon = signal<Brouillon | null>(null);
  protected readonly exercicesModifies = signal<ExerciceForm[]>([]);
  protected readonly enCours = signal(false);
  private readonly traces = signal<ReadonlyMap<number, CourseTraceDto>>(new Map());

  protected readonly lue = computed(() => {
    const seance = this.seance();
    return seance.etat === 'pret' ? seance.valeur : null;
  });
  protected readonly exercices = computed<ExerciceForm[]>(() =>
    (this.lue()?.exercices ?? []).map(exerciceFormFromDto),
  );
  protected readonly chaleurs = computed(() =>
    chaleursDeLaSeance(musclesSollicites(this.exercices(), this.catalogue.parId())),
  );
  protected readonly pose = computed(() => posePour(this.chaleurs()));
  protected readonly date = computed(() => {
    const debut = this.lue()?.startTime;
    if (!debut) return '';
    return new Intl.DateTimeFormat(this.i18n.lang(), { dateStyle: 'full' }).format(new Date(debut));
  });
  protected readonly salle = computed(() => this.salles.parId(this.lue()?.salleId ?? null));
  protected readonly enSalle = computed(
    () =>
      !this.externe() &&
      this.exercices().some(({ cardioType }) => cardioType !== 'COURSE_EXTERIEUR'),
  );
  protected readonly chiffres = computed(() => {
    const duree = this.lue()?.duree;
    const series = this.exercices().reduce((total, exercice) => total + exercice.series.length, 0);
    const kilos = Math.round(tonnage(this.exercices()));
    return [
      ...(kilos ? [{ cle: 'execution.kilos', valeur: this.nombre(kilos) }] : []),
      ...(series ? [{ cle: 'execution.series', valeur: String(series) }] : []),
      ...(duree?.minutes ? [{ cle: 'journal.duration', valeur: dureeComptee(duree) }] : []),
    ];
  });

  protected fiche({ definitionId }: ExerciceForm): ExerciceCatalogue | null {
    return this.catalogue.parId().get(definitionId ?? 0) ?? null;
  }

  protected examiner(fiche: ExerciceCatalogue): void {
    const fiches = this.exercices().flatMap((exercice) => this.fiche(exercice) ?? []);
    void this.examen.ouvrir(fiches, { rang: fiches.indexOf(fiche) });
  }

  protected faconDeNoter(exercice: ExerciceForm): string {
    if (exercice.cardioType || exercice.wodType) return '';
    const fiche = this.catalogue.parId().get(exercice.definitionId ?? 0) ?? null;
    return clesDeLaFaconDeNoter(exercice, fiche)
      .map((cle) => this.i18n.t(cle))
      .join(', ');
  }

  private avantModification = '';
  private libererLeRetour: () => void = () => undefined;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private catalogue: CatalogueService,
    private dialogue: DialogueService,
    private examen: ExamenService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private partage: PartageSeance,
    private router: Router,
    private salles: SallesService,
  ) {}

  ngOnInit(): void {
    this.catalogue.charger();
    this.lire();
    if (this.externe()) return;
    this.lireLActivite();
    this.salles.charger();
  }

  ngOnDestroy(): void {
    this.libererLeRetour();
  }

  peutQuitter(): boolean | Promise<boolean> {
    if (!this.brouillon() || this.empreinte() === this.avantModification) return true;
    return this.dialogue.confirmer({
      titre: this.i18n.t('brouillon.titre'),
      message: this.i18n.t('brouillon.message'),
      action: this.i18n.t('brouillon.action'),
      danger: true,
    });
  }

  protected lire(): void {
    this.seance.set(EN_ATTENTE);
    suivre(this.api.getProgrammeById(this.auth.getUsername()!, this.id()), this.seance);
  }

  protected suitLePrecedent(rang: number): boolean {
    return suitLePrecedent(this.exercices(), rang);
  }

  protected garderLaTrace(trace: CourseTraceDto): void {
    this.traces.update((traces) => new Map(traces).set(trace.id, trace));
  }

  protected filmable({ cardioType, wodType }: ExerciceForm, { serieId }: SerieForm): boolean {
    return !this.externe() && !!serieId && !wodType && cardioType !== 'COURSE_EXTERIEUR';
  }

  protected filmer({ nom, definitionId }: ExerciceForm, serie: SerieForm, rang: number): void {
    const numero = serie.serieId!;
    this.dialogue.ouvrirFeuille<void, DonneesVideoSerie>(VideoSerie, {
      rang,
      exercice: nom,
      definitionId: definitionId ?? null,
      serie,
      serieDuJournal: numero,
      noter: (videoCle) => this.noterLaVideo(numero, videoCle),
    });
  }

  private noterLaVideo(numero: number, videoCle: string | null): void {
    const seance = this.lue()!;
    const exercices = seance.exercices!.map((exercice) => ({
      ...exercice,
      series: exercice.series.map((serie: SerieEnregistree) =>
        serie.id === numero ? { ...serie, videoCle } : serie,
      ),
    }));
    this.seance.set({ etat: 'pret', valeur: { ...seance, exercices } });
  }

  protected choisirLaSalle(): void {
    const seance = this.lue()!;
    this.dialogue
      .ouvrirFeuille<SalleRetenue>(ChoixSalle, { id: seance.salleId ?? null })
      .closed.subscribe((choix) => {
        if (!choix || choix.id === (seance.salleId ?? null)) return;
        this.salles.situer(seance.id, choix.id).subscribe({
          next: () =>
            this.seance.set({ etat: 'pret', valeur: { ...this.lue()!, salleId: choix.id } }),
          error: () => this.notifications.erreur(this.i18n.t('salles.ecritureImpossible')),
        });
      });
  }

  protected preparerLePartage(): void {
    this.enCours.set(true);
    this.partage.preparer(this.lue() as any, this.activite(), this.traces()).subscribe({
      next: (carte) => {
        this.enCours.set(false);
        this.partager.emit(carte);
      },
      error: () => {
        this.enCours.set(false);
        this.notifications.erreur(this.i18n.t('share.error'));
      },
    });
  }

  protected modifier(): void {
    const { titre, note } = this.lue()!;
    this.brouillon.set({ titre: titre ?? '', note: note ?? '' });
    this.exercicesModifies.set(this.exercices());
    this.avantModification = this.empreinte();
    this.libererLeRetour = intercepterRetourNatif(() => {
      void this.annuler();
      return true;
    });
    window.scrollTo?.({ top: 0 });
  }

  protected retoucher(changement: Partial<Brouillon>): void {
    this.brouillon.update((brouillon) => brouillon && { ...brouillon, ...changement });
  }

  protected async annuler(): Promise<void> {
    if (await this.peutQuitter()) this.fermerLEdition();
  }

  protected enregistrer(): void {
    const { id, weekNumber, startTime, endTime } = this.lue()!;
    const { titre, note } = this.brouillon()!;
    const seance = {
      id,
      titre: titre.trim(),
      note: note.trim() || null,
      weekNumber,
      startTime,
      endTime,
      historique: true,
      exercices: this.exercicesModifies().map(exerciceFormToDto),
    };
    this.enCours.set(true);
    this.api.sauvegarderProgramme(this.auth.getUsername()!, seance).subscribe({
      next: () => {
        this.enCours.set(false);
        this.fermerLEdition();
        this.notifications.succes(this.i18n.t('journal.updated'));
        this.lire();
      },
      error: () => {
        this.enCours.set(false);
        this.notifications.erreur(this.i18n.t('journal.updateError'));
      },
    });
  }

  protected async supprimer(): Promise<void> {
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('journal.supprimer.titre'),
      message: this.i18n.t('journal.supprimer.message'),
      action: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!accord) return;
    this.api.deleteProgramme(this.lue()!.id, this.auth.getUsername()!).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('journal.supprimer.fait'));
        this.router.navigate(['/journal'], { replaceUrl: true });
      },
      error: () => this.notifications.erreur(this.i18n.t('journal.deleteError')),
    });
  }

  protected nombre(valeur: number | null | undefined): string {
    return new Intl.NumberFormat(this.i18n.lang(), { maximumFractionDigits: 2 }).format(
      valeur ?? 0,
    );
  }

  private fermerLEdition(): void {
    this.brouillon.set(null);
    this.libererLeRetour();
    window.scrollTo?.({ top: 0 });
  }

  private lireLActivite(): void {
    this.api.getActivites(JOURS_D_ACTIVITES, 'CHIRON_MUSCU').subscribe({
      next: (activites) =>
        this.activite.set(activites.find(({ seanceId }) => seanceId === Number(this.id())) ?? null),
      error: () => undefined,
    });
  }

  private empreinte(): string {
    return JSON.stringify([this.brouillon(), this.exercicesModifies()]);
  }
}
