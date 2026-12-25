import { Injectable, computed, signal } from '@angular/core';
import {
  Observable,
  Subject,
  catchError,
  concatMap,
  from,
  map,
  of,
  switchMap,
  tap,
  throwError,
  timeout,
} from 'rxjs';
import { ExerciceForm } from '../shared/exercise-forms';
import { seanceTypeAvecExercicesDe, seanceTypeAvecValeursDe } from '../shared/seance-type';
import { estUnePanneDeReseau } from '../util/panne-reseau';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';
import { ReseauService } from './reseau.service';

const CLE = 'chiron.envois';
const PATIENCE_MS = 15_000;

export interface MiseAJourDuModele {
  id: string;
  exercices: ExerciceForm[];
  remplacer: boolean;
}

export interface SeanceAEnvoyer {
  titre: string;
  startTime: string;
  [champ: string]: unknown;
}

interface Envoi {
  athlete: string;
  seance: SeanceAEnvoyer;
  modele: MiseAJourDuModele | null;
}

export type SortDeLEnvoi = 'recue' | 'modeleEnEchec' | 'enAttente';

@Injectable({ providedIn: 'root' })
export class EnvoisService {
  private readonly file = signal<Envoi[]>(this.lire());
  private occupe = false;

  readonly arrivee$ = new Subject<void>();
  readonly seancesEnAttente = computed(() =>
    this.file()
      .filter(({ athlete }) => athlete === this.auth.getUsername())
      .map(({ seance }) => seance),
  );

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private reseau: ReseauService,
    private notifications: NotificationService,
    private i18n: I18nService,
  ) {
    reseau.quandIlRevient(() => this.reprendre());
  }

  // WHY: au fond d'une salle le réseau ne tombe pas, il traîne. Passé quinze secondes la séance est
  // gardée ici et repartira seule ; sa clé empêche le serveur de l'écrire deux fois s'il l'avait
  // finalement reçue.
  envoyer(seance: SeanceAEnvoyer, modele: MiseAJourDuModele | null): Observable<SortDeLEnvoi> {
    const athlete = this.auth.getUsername()!;
    const envoi = { athlete, seance: { ...seance, cleEnvoi: seance.startTime }, modele };
    return this.expedier(envoi).pipe(
      map((sort): SortDeLEnvoi => sort),
      catchError((erreur: unknown) => {
        if (!passera(erreur)) return throwError(() => erreur);
        this.reseau.perdu();
        this.garder([...this.file(), envoi]);
        return of<SortDeLEnvoi>('enAttente');
      }),
    );
  }

  reprendre(): void {
    if (this.occupe) return;
    this.occupe = true;
    const miens = this.file().filter(({ athlete }) => athlete === this.auth.getUsername());
    from(miens)
      .pipe(concatMap((envoi) => this.reexpedier(envoi)))
      .subscribe({
        error: () => (this.occupe = false),
        complete: () => (this.occupe = false),
      });
  }

  oublier(seance: SeanceAEnvoyer): void {
    this.garder(this.file().filter((envoi) => envoi.seance !== seance));
  }

  private reexpedier(envoi: Envoi): Observable<unknown> {
    return this.expedier(envoi).pipe(
      tap(() => {
        this.garder(this.file().filter((autre) => autre !== envoi));
        this.arrivee$.next();
        this.notifications.succes(this.i18n.t('envoi.arrivee', { titre: envoi.seance.titre }));
      }),
      catchError((erreur: unknown) => {
        if (passera(erreur)) return throwError(() => erreur);
        this.notifications.erreur(this.i18n.t('envoi.refusee', { titre: envoi.seance.titre }));
        return of(null);
      }),
    );
  }

  private expedier(envoi: Envoi): Observable<'recue' | 'modeleEnEchec'> {
    const { athlete, seance, modele } = envoi;
    return this.api.sauvegarderProgramme(athlete, seance).pipe(
      timeout(PATIENCE_MS),
      switchMap(() => {
        if (!modele) return of('recue' as const);
        const ecrire = modele.remplacer ? seanceTypeAvecExercicesDe : seanceTypeAvecValeursDe;
        return this.api.getProgrammeById(athlete, modele.id).pipe(
          switchMap((type) =>
            this.api.sauvegarderProgramme(athlete, ecrire(type, modele.exercices)),
          ),
          timeout(PATIENCE_MS),
          map(() => 'recue' as const),
          catchError(() => of('modeleEnEchec' as const)),
        );
      }),
      tap(() => this.reseau.retrouve()),
    );
  }

  // WHY: sur un téléphone plein, setItem lève une erreur. Elle doit remonter avant que la séance ne
  // passe pour gardée, sinon l'écran l'effacerait alors qu'elle n'est écrite nulle part.
  private garder(file: Envoi[]): void {
    localStorage.setItem(CLE, JSON.stringify(file));
    this.file.set(file);
  }

  private lire(): Envoi[] {
    try {
      const file = JSON.parse(localStorage.getItem(CLE) ?? '[]');
      return Array.isArray(file) ? file : [];
    } catch {
      return [];
    }
  }
}

function passera(erreur: unknown): boolean {
  return estUnePanneDeReseau(erreur) || (erreur as Error)?.name === 'TimeoutError';
}
