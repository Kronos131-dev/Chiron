import { Injectable, computed, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { Chargement, EN_ATTENTE, suivre } from '../util/chargement';
import { AuthService } from './auth.service';
import { ChironApi, ExerciceDeSalle, MesSalles, Salle } from './chiron-api';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class SallesService {
  readonly mesSalles = signal<Chargement<MesSalles>>(EN_ATTENTE);
  readonly salles = computed(() => this.lues()?.salles ?? []);
  readonly seancesSansSalle = computed(() => this.lues()?.seancesSansSalle ?? 0);
  readonly habituelle = computed(
    () => this.parId(this.lues()?.habituelle ?? null) ?? this.salles()[0] ?? null,
  );

  private readonly lues = computed(() => {
    const mesSalles = this.mesSalles();
    return mesSalles.etat === 'pret' ? mesSalles.valeur : null;
  });
  private athlete: string | null = null;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  charger(): void {
    const athlete = this.auth.getUsername();
    if (athlete !== this.athlete) this.mesSalles.set(EN_ATTENTE);
    this.athlete = athlete;
    suivre(this.api.getSalles(), this.mesSalles);
  }

  parId(id: number | null): Salle | null {
    return this.salles().find((salle) => salle.id === id) ?? null;
  }

  creer(nom: string): Observable<Salle> {
    return this.api
      .creerSalle(nom)
      .pipe(tap((salle) => this.changer((salles) => [...salles, salle])));
  }

  renommer(id: number, nom: string): Observable<Salle> {
    return this.api.renommerSalle(id, nom).pipe(tap((salle) => this.remplacer(salle)));
  }

  supprimer(id: number): Observable<void> {
    return this.api.supprimerSalle(id).pipe(
      map(() => undefined),
      tap(() => this.changer((salles) => salles.filter((salle) => salle.id !== id))),
      tap(() => this.charger()),
    );
  }

  rattacherLesAnciennesSeances(id: number): Observable<Salle> {
    return this.api.rattacherLesAnciennesSeances(id).pipe(
      tap((salle) => this.remplacer(salle)),
      tap(() => this.charger()),
    );
  }

  situer(seanceId: number, id: number | null): Observable<void> {
    return this.api.situerLaSeance(seanceId, id).pipe(tap(() => this.charger()));
  }

  ranger(id: number, definitionId: number, repere: string | null = null): void {
    this.changerLaListe(id, (exercices) =>
      exercices.some((exercice) => exercice.definitionId === definitionId)
        ? exercices.map((exercice) =>
            exercice.definitionId === definitionId ? { definitionId, repere } : exercice,
          )
        : [...exercices, { definitionId, repere }],
    );
    this.ecrire(this.api.rangerExercice(id, definitionId, repere));
  }

  retirer(id: number, definitionId: number): void {
    this.changerLaListe(id, (exercices) =>
      exercices.filter((exercice) => exercice.definitionId !== definitionId),
    );
    this.ecrire(this.api.retirerExercice(id, definitionId));
  }

  private ecrire(ecriture: Observable<unknown>): void {
    ecriture.subscribe({
      error: () => {
        this.notifications.erreur(this.i18n.t('salles.ecritureImpossible'));
        this.charger();
      },
    });
  }

  private changerLaListe(
    id: number,
    changement: (exercices: ExerciceDeSalle[]) => ExerciceDeSalle[],
  ): void {
    const salle = this.parId(id);
    if (salle) this.remplacer({ ...salle, exercices: changement(salle.exercices) });
  }

  private remplacer(remplacante: Salle): void {
    this.changer((salles) =>
      salles.map((salle) => (salle.id === remplacante.id ? remplacante : salle)),
    );
  }

  private changer(changement: (salles: Salle[]) => Salle[]): void {
    this.mesSalles.update((mesSalles) =>
      mesSalles.etat === 'pret'
        ? {
            etat: 'pret',
            valeur: { ...mesSalles.valeur, salles: changement(mesSalles.valeur.salles) },
          }
        : mesSalles,
    );
  }
}
