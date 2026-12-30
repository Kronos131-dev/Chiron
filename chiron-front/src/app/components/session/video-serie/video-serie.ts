import { DIALOG_DATA } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, computed, effect, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorImage,
  phosphorTrash,
  phosphorVideoCamera,
} from '@ng-icons/phosphor-icons/regular';
import { Observable, catchError, finalize, of, repeat, takeWhile, throwError } from 'rxjs';
import { ChironApi, VideoDto } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { aUnAppareilPhoto } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';
import { VIDEO_MAX_OCTETS, VideosService } from '../../../service/videos.service';
import { SerieForm } from '../../../shared/exercise-forms';
import { cleUnique } from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

export interface DonneesVideoSerie {
  rang: number;
  exercice: string;
  definitionId: number | null;
  serie: Pick<SerieForm, 'poids' | 'reps' | 'videoCle'>;
  serieDuJournal: number | null;
  noter: (cle: string | null) => void;
}

type EtatFeuille =
  | 'absente'
  | 'attente'
  | 'echec'
  | 'envoi'
  | 'pause'
  | 'preparation'
  | 'perdue'
  | 'inachevee'
  | 'prete'
  | 'illisible'
  | 'effacee';

const OCTETS_PAR_MO = 1024 * 1024;
const RELECTURE_MS = 2000;
const SANS_VIDEO: readonly EtatFeuille[] = ['absente', 'perdue', 'attente', 'echec'];
const A_REMPLACER: readonly EtatFeuille[] = ['absente', 'perdue', 'inachevee', 'illisible'];

function estEnPreparation(video: VideoDto): boolean {
  return video.etat === 'RECEPTION' && video.recus >= video.taille;
}

@Component({
  selector: 'app-video-serie',
  imports: [Bouton, Feuille, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorImage, phosphorTrash, phosphorVideoCamera })],
  templateUrl: './video-serie.html',
})
export class VideoSerie {
  protected readonly appareilPhoto = aUnAppareilPhoto();
  protected readonly occupe = signal(false);
  protected readonly lectureRatee = signal(false);
  protected readonly probleme = signal<{ cle: string; taille?: number } | null>(null);

  private readonly cle = signal<string | null>(null);
  private readonly essai = signal(0);
  private readonly lue = signal<Chargement<VideoDto | null>>(EN_ATTENTE);

  protected readonly avancee = computed(() => this.videos.avanceeDe(this.cle()));
  private readonly enRoute = computed(() => this.avancee() !== null);

  protected readonly etat = computed<EtatFeuille>(() => {
    const cle = this.cle();
    if (!cle) return 'absente';
    const avancee = this.avancee();
    if (avancee) {
      if (avancee.enPause) return 'pause';
      return avancee.part < 100 ? 'envoi' : 'preparation';
    }
    const lue = this.lue();
    if (lue.etat !== 'pret') return lue.etat;
    if (!lue.valeur) return this.videos.estRefusee(cle) ? 'illisible' : 'perdue';
    switch (lue.valeur.etat) {
      case 'PRETE':
        return 'prete';
      case 'ILLISIBLE':
        return 'illisible';
      case 'EFFACEE':
        return 'effacee';
      default:
        return estEnPreparation(lue.valeur) ? 'preparation' : 'inachevee';
    }
  });
  protected readonly remplacable = computed(() => A_REMPLACER.includes(this.etat()));
  protected readonly supprimable = computed(() => !SANS_VIDEO.includes(this.etat()));
  protected readonly adresse = computed(() => {
    const lue = this.lue();
    const lien = lue.etat === 'pret' ? lue.valeur?.lien : null;
    return lien ? this.api.adresseDeLaVideo(lien) : null;
  });

  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesVideoSerie,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private videos: VideosService,
  ) {
    this.cle.set(donnees.serie.videoCle ?? null);
    effect((nettoyer) => {
      const cle = this.cle();
      this.essai();
      if (!cle || this.enRoute()) return;
      this.lue.set(EN_ATTENTE);
      this.lectureRatee.set(false);
      const lecture = suivre(this.lire(cle), this.lue);
      nettoyer(() => lecture.unsubscribe());
    });
  }

  protected relire(): void {
    this.essai.update((essai) => essai + 1);
  }

  protected reessayer(): void {
    void this.videos.reprendre();
  }

  protected ajouter(champ: HTMLInputElement): void {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    if (fichier.size > VIDEO_MAX_OCTETS) {
      const taille = Math.ceil(fichier.size / OCTETS_PAR_MO);
      this.probleme.set({ cle: 'video.tropLourde', taille });
      return;
    }
    const cle = cleUnique();
    this.probleme.set(null);
    this.occupe.set(true);
    this.rattacher(cle)
      .pipe(finalize(() => this.occupe.set(false)))
      .subscribe({
        next: () => this.confier(cle, fichier),
        error: () => this.probleme.set({ cle: 'video.rattachementImpossible' }),
      });
  }

  protected async supprimer(): Promise<void> {
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('video.supprimer.titre'),
      message: this.i18n.t('video.supprimer.message'),
      action: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!accord) return;
    const cle = this.cle()!;
    this.probleme.set(null);
    this.occupe.set(true);
    this.api
      .supprimerVideo(cle)
      .pipe(
        finalize(() => this.occupe.set(false)),
        catchError((erreur: unknown) => this.supprimerSansReseau(erreur)),
      )
      .subscribe({
        next: () => {
          this.videos.oublier(cle);
          this.changer(null);
        },
        error: () => this.probleme.set({ cle: 'video.suppressionImpossible' }),
      });
  }

  // WHY: la séance en cours n'existe que sur le téléphone. Oublier la clé suffit à en détacher la
  // vidéo, et le serveur efface de lui-même celles qu'aucune série ne réclame.
  private supprimerSansReseau(erreur: unknown): Observable<void> {
    return this.donnees.serieDuJournal === null ? of(undefined) : throwError(() => erreur);
  }

  private rattacher(cle: string): Observable<void> {
    const { serieDuJournal } = this.donnees;
    return serieDuJournal === null ? of(undefined) : this.api.rattacherVideo(serieDuJournal, cle);
  }

  private confier(cle: string, fichier: File): void {
    const { exercice, definitionId, serie } = this.donnees;
    const { poids, reps } = serie;
    this.videos.confier({ cle, fichier, exercice, definitionId, poids, reps });
    this.changer(cle);
  }

  private changer(cle: string | null): void {
    this.cle.set(cle);
    this.donnees.noter(cle);
  }

  private lire(cle: string): Observable<VideoDto | null> {
    return this.api.getVideo(cle).pipe(
      repeat({ delay: RELECTURE_MS }),
      takeWhile(estEnPreparation, true),
      catchError((erreur: unknown) => {
        const absente = erreur instanceof HttpErrorResponse && erreur.status === 404;
        return absente ? of(null) : throwError(() => erreur);
      }),
    );
  }
}
