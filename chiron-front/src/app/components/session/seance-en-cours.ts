import {
  Injectable,
  WritableSignal,
  computed,
  effect,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { ActiveSessionService, SEANCE_LIBRE } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import { CatalogueService } from '../../service/catalogue.service';
import {
  ChironApi,
  ExerciceDefinitionDto,
  MuscleSollicite,
  PassagePrecedent,
} from '../../service/chiron-api';
import { EnvoisService } from '../../service/envois.service';
import { I18nService } from '../../service/i18n.service';
import { conseillerLaSerie } from '../../shared/conseil-serie';
import {
  avecLaDerniereCharge,
  avecLesChargesDIci,
  passageEnSalle,
} from '../../shared/passage-en-salle';
import { dureeDuRepos } from '../../shared/repos';
import { ReposService } from '../../service/repos.service';
import { SallesService } from '../../service/salles.service';
import { vibrerDeReussite, vibrerLegerement } from '../../service/haptique';
import {
  BlockType,
  DegressifForm,
  ExerciceForm,
  SerieForm,
  exerciceFormFromDto,
  exerciceFormToDto,
  makeEmptyDegressif,
  makeEmptyExercice,
  pourUneAutreSeance,
} from '../../shared/exercise-forms';
import {
  ListeModifiable,
  ajouterSerie,
  avecUnePremiereSerie,
  commeLaDerniereFois,
  delier,
  deplacer,
  estFini,
  etapeDansLeBloc,
  exerciceSuivant,
  lierAuSuivant,
  modifierExercice,
  musclesSollicites,
  nouvelExercice,
  premiereAFaire,
  reglerDegressifs,
  reglerSerie,
  retirerSerie,
  sansBlocSolitaire,
  seriesFaites,
  seulementCeQuiEstFait,
} from '../../shared/seance-active';
import { chargesDe, ramener, unRepMax } from '../../shared/soulevement';
import { getIsoWeekNumber, nowAsLocalDateTime } from '../../util/local-date-time';

export interface OptionsDEnregistrement {
  toutesLesSeries: boolean;
  exercicesDuModele: boolean;
}

export interface SeanceTerminee {
  titre: string;
  startTime: string;
  endTime: string;
  exercices: ExerciceForm[];
  muscles: MuscleSollicite[];
  modeleAJour: boolean | null;
  enAttente: boolean;
}

const ARRONDI_DE_CALCUL = 1e-6;

function depasse(valeur: number, reference: number): boolean {
  return valeur > reference + ARRONDI_DE_CALCUL;
}

@Injectable()
export class SeanceEnCours implements ListeModifiable {
  readonly exercices;
  readonly titre;
  readonly note;
  readonly interactive;
  readonly debut;

  private readonly choisi = signal<ExerciceForm['id'] | null>(null);
  private readonly passages = signal<Record<number, PassagePrecedent | null>>({});
  private readonly exercicesAuDepart = signal('');
  private salleSuivie: number | null = null;
  private readonly chargesASituer = signal<ReadonlySet<ExerciceForm['id']>>(new Set());
  private readonly chargesATrouver = signal<ReadonlySet<ExerciceForm['id']>>(new Set());

  readonly derniereValidee = signal<SerieForm['id'] | null>(null);
  readonly courant = computed<ExerciceForm | null>(() => {
    const exercices = this.exercices();
    return (
      exercices.find(({ id }) => id === this.choisi()) ??
      exercices.find((exercice) => !estFini(exercice)) ??
      exercices.at(-1) ??
      null
    );
  });
  readonly serieActive = linkedSignal<ExerciceForm | null, SerieForm['id'] | null>({
    source: this.courant,
    computation: (exercice, avant) => {
      const memeExercice = avant?.source?.id === exercice?.id;
      const gardee = exercice?.series.find(({ id }) => id === avant?.value);
      if (memeExercice && gardee) return gardee.id;
      return exercice ? (premiereAFaire(exercice)?.id ?? null) : null;
    },
  });
  readonly suivant = computed(() => {
    const courant = this.courant();
    return courant ? exerciceSuivant(this.exercices(), courant) : null;
  });
  readonly rang = computed(() => this.exercices().findIndex(({ id }) => id === this.courant()?.id));
  readonly faites = computed(() =>
    this.exercices().reduce((total, exercice) => total + seriesFaites(exercice), 0),
  );
  readonly total = computed(() =>
    this.exercices().reduce((total, { series }) => total + series.length, 0),
  );
  readonly salleId = computed(() => {
    if (this.seulementDehors()) return null;
    const choisie = this.memoire.salleChoisie();
    return choisie === undefined ? (this.salles.habituelle()?.id ?? null) : choisie;
  });
  readonly salle = computed(() => this.salles.parId(this.salleId()));
  readonly seulementDehors = computed(() => {
    const exercices = this.exercices();
    return (
      exercices.length > 0 && exercices.every(({ cardioType }) => cardioType === 'COURSE_EXTERIEUR')
    );
  });
  readonly passage = computed(() => {
    const id = this.courant()?.definitionId;
    return passageEnSalle(id ? (this.passages()[id] ?? null) : null, this.salleId());
  });
  readonly repere = computed(() => {
    const id = this.courant()?.definitionId;
    const rangee = this.salle()?.exercices.find(({ definitionId }) => definitionId === id);
    return rangee?.repere ?? null;
  });
  readonly passageConnu = computed(() => {
    const id = this.courant()?.definitionId;
    return !id || this.passages()[id] !== undefined;
  });
  readonly fiche = computed(
    () => this.catalogue.parId().get(this.courant()?.definitionId ?? 0) ?? null,
  );
  readonly suitUnModele = computed(() => !this.interactive() && !this.estLibre());
  readonly conseil = computed(() => {
    const exercice = this.courant();
    return (
      exercice &&
      conseillerLaSerie({
        exercice,
        serie: exercice.series.find(({ id }) => id === this.serieActive()),
        fiche: this.fiche(),
        passage: this.passage().comparable,
        chargeDAilleurs: this.passage().derniereSeanceAilleurs,
        suitUnModele: this.suitUnModele(),
      })
    );
  });
  readonly exercicesChanges = computed(
    () => this.exercicesAuDepart() !== this.empreinte(this.exercices()),
  );

  constructor(
    private memoire: ActiveSessionService,
    private api: ChironApi,
    private auth: AuthService,
    private catalogue: CatalogueService,
    private repos: ReposService,
    private i18n: I18nService,
    private envois: EnvoisService,
    private salles: SallesService,
  ) {
    this.exercices = memoire.exercices;
    this.titre = memoire.titre;
    this.note = memoire.note;
    this.interactive = memoire.interactive;
    this.debut = memoire.startedAt;
    effect(() => this.suivreLaSalle(this.passages(), this.salleId()));
    effect(() => {
      if (this.salles.mesSalles().etat !== 'attente') {
        this.trouverLesCharges(this.passages(), this.salleId());
      }
    });
  }

  ouvrir(id: string | null, interactive: boolean): Observable<void> {
    this.catalogue.charger();
    this.repos.charger();
    this.salles.charger();
    const seance = id ?? SEANCE_LIBRE;
    if (this.memoire.isActiveFor(seance)) {
      if (interactive) this.interactive.set(true);
      this.exercicesAuDepart.set(this.empreinte(this.exercices()));
      return of(undefined);
    }
    if (seance === SEANCE_LIBRE) {
      const titre = interactive ? 'session.interactiveTitle' : 'session.newSession';
      this.memoire.start(SEANCE_LIBRE, this.i18n.t(titre), [], interactive);
      return of(undefined);
    }
    return this.lire(seance).pipe(
      map((dto) => {
        const exercices = ((dto.exercices ?? []) as unknown[])
          .map(exerciceFormFromDto)
          .map((exercice) => ({ ...exercice, series: exercice.series.map(pourUneAutreSeance) }));
        const aFaireUneFois = interactive || dto.preparee === true;
        this.memoire.start(seance, dto.titre ?? '', exercices, aFaireUneFois, dto.note ?? '');
        if (dto.salleId) this.memoire.salleChoisie.set(dto.salleId);
        if (dto.preparee) this.chargesATrouver.set(new Set(exercices.map(({ id }) => id)));
        else this.attendreLesChargesDIci();
        this.garder();
        this.exercicesAuDepart.set(this.empreinte(exercices));
        this.chargerTousLesPassages();
      }),
    );
  }

  garder(): void {
    this.memoire.snapshot();
  }

  choisirLaSalle(id: number | null): void {
    this.memoire.salleChoisie.set(id);
    this.attendreLesChargesDIci();
    this.garder();
  }

  private suivreLaSalle(
    passages: Record<number, PassagePrecedent | null>,
    salleId: number | null,
  ): void {
    if (salleId === null) return;
    if (this.salleSuivie !== null && this.salleSuivie !== salleId) {
      untracked(() => this.attendreLesChargesDIci());
    }
    this.salleSuivie = salleId;
    this.mettreLesChargesDIci(passages, salleId);
  }

  private attendreLesChargesDIci(): void {
    this.chargesASituer.set(new Set(this.exercices().map(({ id }) => id)));
  }

  private mettreLesChargesDIci(
    passages: Record<number, PassagePrecedent | null>,
    salleId: number,
  ): void {
    this.aLaLecture(this.chargesASituer, passages, (exercice, passage) =>
      avecLesChargesDIci(exercice, passage, salleId),
    );
  }

  private trouverLesCharges(
    passages: Record<number, PassagePrecedent | null>,
    salleId: number | null,
  ): void {
    this.aLaLecture(this.chargesATrouver, passages, (exercice, passage) =>
      avecLaDerniereCharge(exercice, passage, salleId),
    );
  }

  private aLaLecture(
    attendus: WritableSignal<ReadonlySet<ExerciceForm['id']>>,
    passages: Record<number, PassagePrecedent | null>,
    changer: (exercice: ExerciceForm, passage: PassagePrecedent) => ExerciceForm,
  ): void {
    const enAttente = attendus();
    if (!enAttente.size) return;
    const lus = untracked(this.exercices).filter(
      ({ id, definitionId }) => enAttente.has(id) && !!definitionId && passages[definitionId],
    );
    if (!lus.length) return;
    attendus.set(new Set([...enAttente].filter((id) => !lus.some((lu) => lu.id === id))));
    const changes = new Map(
      lus.map((exercice) => [exercice.id, changer(exercice, passages[exercice.definitionId!]!)]),
    );
    this.exercices.update((liste) => liste.map((exercice) => changes.get(exercice.id) ?? exercice));
    untracked(() => this.garder());
  }

  private chargeEcriteALaMain(id: ExerciceForm['id'] | undefined): void {
    [this.chargesASituer, this.chargesATrouver].forEach((attendus) =>
      attendus.update((ids) => new Set([...ids].filter((autre) => autre !== id))),
    );
  }

  chargerLePassage(): void {
    this.lirePassage(this.courant()?.definitionId);
  }

  // WHY: la salle de sport est souvent en sous-sol. La dernière performance de chaque exercice se lit
  // au départ, tant que le réseau est là, plutôt qu'au moment d'en avoir besoin.
  private chargerTousLesPassages(): void {
    this.exercices().forEach(({ definitionId }) => this.lirePassage(definitionId));
  }

  private lirePassage(id: number | null | undefined): void {
    if (id) this.passageDe(id).subscribe();
  }

  passageDe(id: number): Observable<PassagePrecedent | null> {
    const connu = this.passages()[id];
    if (connu !== undefined) return of(connu);
    return this.api.getPassageAAfficher(id).pipe(
      tap((passage) => this.passages.update((tous) => ({ ...tous, [id]: passage }))),
      catchError(() => of(null)),
    );
  }

  aller(id: ExerciceForm['id']): void {
    this.choisi.set(id);
  }

  regler(serie: SerieForm['id'], changement: Partial<SerieForm>): void {
    if (changement.poids !== undefined) this.chargeEcriteALaMain(this.courant()?.id);
    this.changerLeCourant((exercice) => reglerSerie(exercice, serie, changement));
  }

  suivreLeConseil(): void {
    const serie = this.serieActive();
    const conseil = this.conseil();
    if (serie !== null && conseil) this.regler(serie, { poids: conseil.poids });
  }

  valider(): boolean {
    const exercice = this.courant();
    const serie = exercice?.series.find(({ id }) => id === this.serieActive());
    if (!exercice || !serie) return false;

    const record = this.estUnRecord(exercice, serie);
    this.changerLeCourant((e) => reglerSerie(e, serie.id, { faite: true, record }));
    this.derniereValidee.set(serie.id);
    if (record) vibrerDeReussite();
    else vibrerLegerement();

    this.passerALaSuite(exercice, serie);
    return record;
  }

  private passerALaSuite(exercice: ExerciceForm, serie: SerieForm, avecRepos = true): void {
    const aJour = this.exercices().find(({ id }) => id === exercice.id)!;
    const { etape, repos } = etapeDansLeBloc(this.exercices(), aJour);
    if (avecRepos && repos && !this.toutEstFait()) {
      this.repos.demarrer(
        dureeDuRepos(this.repos.prefs(), this.exercices(), exercice, serie),
        etape?.exercice.nom ?? this.suivant()?.nom,
      );
    }
    if (etape) {
      this.choisi.set(etape.exercice.id);
      this.serieActive.set(etape.serie.id);
    } else {
      this.choisi.set(exercice.id);
      this.serieActive.set(null);
    }
  }

  appliquerLaCommande(exercices: ExerciceForm[]): () => boolean {
    const avant = this.exercices();
    const choisi = this.courant()?.id ?? null;
    const anciennes = new Set(avant.flatMap(({ series }) => series));
    const dejaFaites = new Set([...anciennes].filter(({ faite }) => faite).map(({ id }) => id));

    const appliques = exercices.map((exercice) => this.avecSesRecords(exercice, anciennes));
    this.exercices.set(appliques);
    this.choisi.set(appliques.some(({ id }) => id === choisi) ? choisi : null);
    const dites = appliques.flatMap((exercice) =>
      exercice.series
        .filter(({ id, faite }) => faite && !dejaFaites.has(id))
        .map((serie) => ({ exercice, serie })),
    );
    const derniere = dites.at(-1);
    if (derniere) this.passerALaSuite(derniere.exercice, derniere.serie, dites.length === 1);
    vibrerLegerement();
    this.garder();

    return () => {
      if (this.exercices() !== appliques) return false;
      this.exercices.set(avant);
      this.choisi.set(choisi);
      if (dites.length === 1) this.repos.arreter();
      this.garder();
      return true;
    };
  }

  private avecSesRecords(exercice: ExerciceForm, anciennes: ReadonlySet<SerieForm>): ExerciceForm {
    if (exercice.series.every((serie) => !serie.faite || anciennes.has(serie))) return exercice;
    const series = exercice.series.map((serie, rang) => {
      if (!serie.faite || anciennes.has(serie)) return serie;
      const jusquIci = { ...exercice, series: exercice.series.slice(0, rang) };
      return { ...serie, record: this.estUnRecord(jusquIci, serie) };
    });
    return { ...exercice, series };
  }

  rouvrir(serie: SerieForm['id']): void {
    this.changerLeCourant((e) => reglerSerie(e, serie, { faite: false, record: false }));
    this.serieActive.set(serie);
  }

  ajouterSerie(): void {
    this.changerLeCourant(ajouterSerie);
    this.serieActive.set(this.courant()?.series.at(-1)?.id ?? null);
  }

  retirerSerie(serie: SerieForm['id']): void {
    this.changerLeCourant((e) => retirerSerie(e, serie));
    const courant = this.courant();
    this.serieActive.set(courant ? (premiereAFaire(courant)?.id ?? null) : null);
  }

  ajouterDegressif(serie: SerieForm['id']): void {
    this.changerLeCourant((e) =>
      reglerDegressifs(e, serie, (liste) => [...liste, makeEmptyDegressif()]),
    );
  }

  reglerDegressif(
    serie: SerieForm['id'],
    degressif: DegressifForm['id'],
    changement: Partial<DegressifForm>,
  ): void {
    this.changerLeCourant((e) =>
      reglerDegressifs(e, serie, (liste) =>
        liste.map((d) => (d.id === degressif ? { ...d, ...changement } : d)),
      ),
    );
  }

  retirerDegressif(serie: SerieForm['id'], degressif: DegressifForm['id']): void {
    this.changerLeCourant((e) =>
      reglerDegressifs(e, serie, (liste) => liste.filter(({ id }) => id !== degressif)),
    );
  }

  changer(id: ExerciceForm['id'], changement: Partial<ExerciceForm>): void {
    this.exercices.update((liste) =>
      modifierExercice(liste, id, (exercice) => ({ ...exercice, ...changement })),
    );
    this.garder();
  }

  ajouter(definition: ExerciceDefinitionDto | null, aLaPlaceDe?: ExerciceForm['id']): ExerciceForm {
    const exercice = definition
      ? nouvelExercice(definition, this.i18n.pick(definition.nomFr, definition.nomEn))
      : avecUnePremiereSerie(makeEmptyExercice(this.i18n.t('execution.exerciceLibre')), null);
    if (aLaPlaceDe === undefined) {
      this.exercices.update((liste) => [...liste, exercice]);
    } else {
      this.exercices.update((liste) => modifierExercice(liste, aLaPlaceDe, () => exercice));
      this.choisi.set(exercice.id);
    }
    if (definition) this.reprendreLaDerniereFois(exercice.id, definition.id);
    this.garder();
    return exercice;
  }

  retirer(id: ExerciceForm['id']): void {
    if (this.choisi() === id) this.choisi.set(null);
    this.exercices.update((liste) =>
      sansBlocSolitaire(liste.filter((exercice) => exercice.id !== id)),
    );
    this.garder();
  }

  deplacer(depuis: number, vers: number): void {
    this.exercices.update((liste) => sansBlocSolitaire(deplacer(liste, depuis, vers)));
    this.garder();
  }

  lierAuSuivant(id: ExerciceForm['id'], type: BlockType): void {
    this.exercices.update((liste) => lierAuSuivant(liste, id, type));
    this.garder();
  }

  delier(blocId: number): void {
    this.exercices.update((liste) => delier(liste, blocId));
    this.garder();
  }

  enregistrer({
    toutesLesSeries,
    exercicesDuModele,
  }: OptionsDEnregistrement): Observable<SeanceTerminee> {
    const modele = this.suitUnModele() ? this.memoire.routineId() : null;
    const tous = this.exercices();
    const faits = toutesLesSeries ? tous : seulementCeQuiEstFait(tous);
    const seance = {
      id: null,
      modeleId: this.estLibre() ? null : Number(this.memoire.routineId()),
      titre: this.titre(),
      note: this.note() || null,
      weekNumber: getIsoWeekNumber(new Date()),
      startTime: this.debut() ?? nowAsLocalDateTime(),
      endTime: nowAsLocalDateTime(),
      historique: true,
      salleId: this.salleId(),
      exercices: faits.map(exerciceFormToDto),
    };

    const envoi = this.envois.envoyer(
      seance,
      modele ? { id: modele, exercices: tous, remplacer: exercicesDuModele } : null,
    );
    return envoi.pipe(
      map((sort) => {
        const bilan = {
          titre: seance.titre,
          startTime: seance.startTime,
          endTime: seance.endTime,
          exercices: faits,
          muscles: musclesSollicites(faits, this.catalogue.parId()),
          modeleAJour: modele ? sort !== 'modeleEnEchec' : null,
          enAttente: sort === 'enAttente',
        };
        this.memoire.clear();
        this.repos.arreter();
        return bilan;
      }),
    );
  }

  private estLibre(): boolean {
    return this.memoire.routineId() === SEANCE_LIBRE;
  }

  private toutEstFait(): boolean {
    return this.exercices().every(estFini);
  }

  private estUnRecord(exercice: ExerciceForm, serie: SerieForm): boolean {
    const connu = exercice.definitionId ? this.passages()[exercice.definitionId] : null;
    const passage = passageEnSalle(connu ?? null, this.salleId()).comparable;
    if (!passage || !serie.reps || chargesDe(exercice) === 0) return false;
    const dejaFaites = exercice.series.filter(({ faite }) => faite);
    if (!serie.poids) {
      const sansCharge = dejaFaites.filter(({ poids }) => !poids).map(({ reps }) => reps ?? 0);
      const reference = passage.repsSansCharge ?? 0;
      return reference > 0 && serie.reps > Math.max(reference, ...sansCharge);
    }
    const commeIci = (poids: number) => ramener(poids, passage.exercice, exercice);
    const mieux = Math.max(commeIci(passage.meilleur1Rm), ...dejaFaites.map(unRepMax));
    const plusLourd = Math.max(
      commeIci(passage.chargeMax),
      ...dejaFaites.map(({ poids }) => poids ?? 0),
    );
    return depasse(unRepMax(serie), mieux) || depasse(serie.poids, plusLourd);
  }

  private reprendreLaDerniereFois(id: ExerciceForm['id'], definitionId: number): void {
    this.api.getPassagePrecedent(definitionId).subscribe({
      next: (passage) => {
        this.passages.update((tous) => ({ ...tous, [definitionId]: passage }));
        const { depart } = passageEnSalle(passage, this.salleId());
        if (!depart) return;
        this.exercices.update((liste) =>
          modifierExercice(liste, id, (exercice) => commeLaDerniereFois(exercice, depart.exercice)),
        );
        this.garder();
      },
      error: () => undefined,
    });
  }

  private changerLeCourant(changer: (exercice: ExerciceForm) => ExerciceForm): void {
    const courant = this.courant();
    if (!courant) return;
    this.choisi.set(courant.id);
    this.exercices.update((liste) => modifierExercice(liste, courant.id, changer));
    this.garder();
  }

  private lire(id: string): Observable<any> {
    return this.api.getProgrammeALancer(this.auth.getUsername()!, id);
  }

  private empreinte(exercices: ExerciceForm[]): string {
    return exercices.map(({ id }) => id).join();
  }
}
