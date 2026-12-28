import { HttpErrorResponse, HttpEventType, HttpResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import {
  Observable,
  Subject,
  filter,
  lastValueFrom,
  switchMap,
  takeUntil,
  tap,
  timeout,
  timer,
} from 'rxjs';
import { estUnePanneDeReseau } from '../util/panne-reseau';
import { TableLocale } from '../util/table-locale';
import { AuthService } from './auth.service';
import { ChironApi, OuvertureVideoDto, VideoDto } from './chiron-api';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';
import { ReseauService } from './reseau.service';

export const VIDEO_MAX_OCTETS = 100 * 1024 * 1024;

const MORCEAU_OCTETS = 5 * 1024 * 1024;
const SILENCE_MAX_MS = 30_000;
const PREPARATION_MS = 2000;
const NOUVEL_ESSAI_MS = 30_000;
const PREMIERE_ATTENTE_MS = 5000;
const GARDEE_MS = 30 * 86_400_000;
const REFUS = [400, 404, 413, 422];

export interface VideoAEnvoyer extends Omit<OuvertureVideoDto, 'taille'> {
  fichier: Blob;
}

export interface Avancee {
  part: number;
  enPause: boolean;
}

interface Envoi extends VideoAEnvoyer {
  athlete: string;
  confieeLe: number;
}

class MorceauPerdu extends Error {}

@Injectable({ providedIn: 'root' })
export class VideosService {
  private readonly table = new TableLocale('chiron-videos', 'envois');
  private readonly file = signal<readonly Envoi[]>([]);
  private readonly recus = signal<ReadonlyMap<string, number>>(new Map());
  private readonly enPause = signal(false);
  private readonly refusees = signal<ReadonlySet<string>>(new Set());
  private readonly oubliee$ = new Subject<string>();
  private readonly relue = this.relire();
  private rappel?: ReturnType<typeof setTimeout>;
  private readonly enCopie = new Set<string>();
  private occupe = false;
  private morceauxPerdus = 0;
  private pasAvant = 0;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private reseau: ReseauService,
    private notifications: NotificationService,
    private i18n: I18nService,
  ) {
    reseau.quandIlRevient(() => {
      if (Date.now() >= this.pasAvant) void this.reprendre();
    });
  }

  avanceeDe(cle: string | null): Avancee | null {
    const envoi = this.file().find((autre) => autre.cle === cle);
    if (!envoi) return null;
    const recus = this.recus().get(envoi.cle) ?? 0;
    return {
      part: Math.floor((100 * recus) / envoi.fichier.size),
      enPause: this.enPause(),
    };
  }

  estRefusee(cle: string): boolean {
    return this.refusees().has(cle);
  }

  confier(video: VideoAEnvoyer): void {
    const envoi = { ...video, athlete: this.auth.getUsername()!, confieeLe: Date.now() };
    this.file.update((file) => [...file, envoi]);
    void this.mettreALAbri(envoi).then(() => this.reprendre());
  }

  oublier(cle: string): void {
    this.oubliee$.next(cle);
    this.lacher(cle);
  }

  async reprendre(): Promise<void> {
    if (this.occupe) return;
    this.occupe = true;
    clearTimeout(this.rappel);
    await this.relue;
    this.enPause.set(false);
    try {
      for (let envoi = this.prochain(); envoi; envoi = this.prochain()) await this.expedier(envoi);
    } catch (erreur) {
      this.patienter(erreur);
    } finally {
      this.occupe = false;
    }
  }

  // WHY: Android prête le fichier de la caméra, il peut le reprendre ou le modifier et chaque lecture
  // échoue alors. La copie relue dans la base du téléphone appartient à l'application.
  private async mettreALAbri(envoi: Envoi): Promise<void> {
    const { cle, fichier } = envoi;
    this.enCopie.add(cle);
    await this.table.dans('readwrite', (table) => table.put(envoi, cle));
    const copie: Envoi | null = await this.table.dans('readonly', (table) => table.get(cle));
    if (copie?.fichier.size === fichier.size) {
      this.file.update((file) => file.map((autre) => (autre === envoi ? copie : autre)));
    }
    this.enCopie.delete(cle);
  }

  private prochain(): Envoi | undefined {
    return this.file().find(
      ({ athlete, cle }) => athlete === this.auth.getUsername() && !this.enCopie.has(cle),
    );
  }

  private async expedier(envoi: Envoi): Promise<void> {
    const { cle, fichier, exercice, definitionId, poids, reps } = envoi;
    const ouverture = { cle, taille: fichier.size, exercice, definitionId, poids, reps };
    try {
      let video = await this.demander(cle, this.api.ouvrirVideo(ouverture));
      while (video?.etat === 'RECEPTION') {
        this.noter(cle, video.recus);
        video =
          video.recus < fichier.size
            ? await this.envoyerLaSuite(envoi, video.recus)
            : await this.attendreLaPreparation(cle);
      }
      if (video) this.annoncer(envoi, video);
    } catch (erreur) {
      if (!this.estUnRefus(envoi, erreur)) throw erreur;
      this.refusees.update((refusees) => new Set(refusees).add(cle));
      this.notifications.erreur(this.i18n.t('video.refusee', { exercice: this.nom(envoi) }));
    }
    this.lacher(cle);
  }

  private async envoyerLaSuite(envoi: Envoi, debut: number): Promise<VideoDto | null> {
    const morceau = envoi.fichier.slice(debut, debut + MORCEAU_OCTETS);
    try {
      const video = await this.envoyerMorceau(envoi.cle, debut, morceau);
      this.morceauxPerdus = 0;
      return video;
    } catch (erreur) {
      if (this.estUnRefus(envoi, erreur)) throw erreur;
      this.morceauxPerdus++;
      void this.signaler(envoi.cle, debut, morceau, erreur);
      throw new MorceauPerdu();
    }
  }

  private async envoyerMorceau(
    cle: string,
    debut: number,
    morceau: Blob,
  ): Promise<VideoDto | null> {
    const envoi = this.api.envoyerMorceauDeVideo(cle, debut, morceau).pipe(
      tap((evenement) => {
        if (evenement.type === HttpEventType.UploadProgress) {
          this.noter(cle, debut + evenement.loaded);
        }
      }),
    );
    const dernier = await this.demander(cle, envoi);
    const video = dernier instanceof HttpResponse ? dernier.body : null;
    const bloquee = video?.etat === 'RECEPTION' && video.recus <= debut;
    if (bloquee) throw new Error(`Le serveur n'a rien pris à partir de l'octet ${debut}.`);
    return video;
  }

  private async signaler(cle: string, debut: number, morceau: Blob, erreur: unknown) {
    const essai = this.morceauxPerdus;
    const statut = erreur instanceof HttpErrorResponse ? erreur.status : 0;
    const lecture = await lectureDe(morceau);
    this.api
      .signalerEchecDeVideo(cle, { debut, statut, erreur: nomDe(erreur), lecture, essai })
      .subscribe({ error: () => undefined });
  }

  private attendreLaPreparation(cle: string): Promise<VideoDto | null> {
    return this.demander(cle, timer(PREPARATION_MS).pipe(switchMap(() => this.api.getVideo(cle))));
  }

  // WHY: au fond d'une salle le réseau ne tombe pas, il traîne. Un morceau peut prendre une minute ;
  // seul un silence compte, pas la durée totale.
  private demander<T>(cle: string, source: Observable<T>): Promise<T | null> {
    const abandon = this.oubliee$.pipe(filter((autre) => autre === cle));
    return lastValueFrom(source.pipe(timeout({ each: SILENCE_MAX_MS }), takeUntil(abandon)), {
      defaultValue: null,
    });
  }

  private estUnRefus({ athlete }: Envoi, erreur: unknown): boolean {
    return (
      erreur instanceof HttpErrorResponse &&
      REFUS.includes(erreur.status) &&
      athlete === this.auth.getUsername()
    );
  }

  private annoncer(envoi: Envoi, { etat }: VideoDto): void {
    const exercice = this.nom(envoi);
    if (etat === 'PRETE') this.notifications.succes(this.i18n.t('video.arrivee', { exercice }));
    if (etat === 'ILLISIBLE') this.notifications.erreur(this.i18n.t('video.ratee', { exercice }));
  }

  private nom({ exercice }: Envoi): string {
    return exercice || this.i18n.t('execution.exerciceLibre');
  }

  private patienter(erreur: unknown): void {
    this.enPause.set(true);
    if (estUnePanneDeReseau(erreur)) this.reseau.perdu();
    const attente = erreur instanceof MorceauPerdu ? this.attenteApresPerte() : NOUVEL_ESSAI_MS;
    this.rappel = setTimeout(() => void this.reprendre(), attente);
  }

  // WHY: un morceau perdu ne prouve pas que le réseau l'est. Se dire hors ligne ferait repartir l'envoi à
  // la première autre requête réussie, donc aussitôt, et en boucle.
  private attenteApresPerte(): number {
    const attente = Math.min(NOUVEL_ESSAI_MS, PREMIERE_ATTENTE_MS * 2 ** (this.morceauxPerdus - 1));
    this.pasAvant = Date.now() + attente;
    return attente;
  }

  private noter(cle: string, octets: number): void {
    this.recus.update((recus) => new Map(recus).set(cle, octets));
  }

  private lacher(cle: string): void {
    this.file.update((file) => file.filter((envoi) => envoi.cle !== cle));
    void this.table.dans('readwrite', (table) => table.delete(cle));
  }

  private async relire(): Promise<void> {
    const gardes: Envoi[] = (await this.table.dans('readonly', (table) => table.getAll())) ?? [];
    gardes.filter(estPerimee).forEach(({ cle }) => this.lacher(cle));
    this.file.update((file) => [
      ...gardes.filter((envoi) => !estPerimee(envoi) && !file.some(({ cle }) => cle === envoi.cle)),
      ...file,
    ]);
  }
}

async function lectureDe(morceau: Blob): Promise<string> {
  try {
    await morceau.arrayBuffer();
    return 'lisible';
  } catch (erreur) {
    return nomDe(erreur);
  }
}

function nomDe(erreur: unknown): string {
  return (erreur as Error)?.name || 'inconnue';
}

function estPerimee({ confieeLe }: Envoi): boolean {
  return confieeLe < Date.now() - GARDEE_MS;
}
