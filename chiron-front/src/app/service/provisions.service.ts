import { Injectable, computed, effect, signal, untracked } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import {
  Observable,
  catchError,
  defaultIfEmpty,
  defer,
  firstValueFrom,
  from,
  last,
  lastValueFrom,
  mergeMap,
  of,
} from 'rxjs';
import { fichiersDuModele } from '../components/ui/achille/fichiers';
import { estImmersif } from '../shared/navigation';
import { imageDeLaPose } from '../shared/poses';
import { auCalme } from '../util/au-calme';
import { AuthService } from './auth.service';
import { CatalogueService } from './catalogue.service';
import { ChironApi } from './chiron-api';
import { MemoireReponses } from './memoire-reponses';
import { cleDeMemoire } from './memoire.interceptor';
import { NavigationService } from './navigation.service';
import { estNatif } from './plateforme';
import { ReseauService } from './reseau.service';
import { StatueAffichee } from './statue-affichee';

const HEURE_MS = 3_600_000;
const ENTRE_DEUX_TOURNEES_MS = HEURE_MS;
const SEANCES_FRAICHES_MS = 12 * HEURE_MS;
const FICHES_FRAICHES_MS = 7 * 24 * HEURE_MS;
const SEANCES_GARDEES = 20;
const LECTURES_DE_FRONT = 3;
const PATIENCE_DU_GARDIEN_MS = 45_000;

export interface Carnet {
  seances: number;
  seancesLe: number;
  fiches: number;
  fichesLe: number;
  empreinte: string;
}

const CARNET_VIDE: Carnet = { seances: 0, seancesLe: 0, fiches: 0, fichesLe: 0, empreinte: '' };

interface Connexion {
  saveData?: boolean;
  effectiveType?: string;
}

function connexionComptee(): boolean {
  const connexion = (navigator as Navigator & { connection?: Connexion }).connection;
  return !!connexion?.saveData || !!connexion?.effectiveType?.includes('2g');
}

const patienter = (duree: number) => new Promise<void>((suite) => setTimeout(suite, duree));

// WHY: la salle est souvent au sous-sol. Tout ce qu'une séance demande est donc descendu sur le
// téléphone tant qu'il y a du réseau, et la réserve se refait d'elle-même à chaque passage.
@Injectable({ providedIn: 'root' })
export class ProvisionsService {
  readonly carnet = signal<Carnet>(CARNET_VIDE);
  readonly modele = signal(false);
  readonly enCours = signal(false);
  readonly completes = computed(
    () => this.modele() && this.carnet().seancesLe > 0 && this.carnet().fiches > 0,
  );
  private derniereTournee = 0;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private catalogue: CatalogueService,
    private memoire: MemoireReponses,
    private navigation: NavigationService,
    private reseau: ReseauService,
    private versions: SwUpdate,
    private affichee: StatueAffichee,
  ) {
    reseau.quandIlRevient(() => void this.completer());
    effect(() => {
      navigation.url();
      const changees = memoire.seancesChangeesLe() > untracked(this.carnet).seancesLe;
      if (changees) auCalme(() => void this.completer());
    });
    let gardee = untracked(affichee.statue);
    effect(() => {
      const statue = affichee.statue();
      if (statue === gardee) return;
      gardee = statue;
      this.derniereTournee = 0;
      auCalme(() => void this.completer());
    });
  }

  async inventorier(): Promise<void> {
    const garde = await this.memoire.lire(this.cleDuCarnet());
    this.carnet.set((garde?.corps as Carnet | undefined) ?? CARNET_VIDE);
    this.modele.set(await this.modeleGarde());
  }

  async completer({ toutDeSuite = false } = {}): Promise<boolean> {
    if (this.enCours() || !this.auth.isLoggedIn()) return false;
    if (!toutDeSuite && !this.tourneeUtile()) return false;
    this.enCours.set(true);
    this.derniereTournee = Date.now();
    try {
      await this.inventorier();
      const exercices = await this.garderLesSeances(toutDeSuite);
      await this.garderLesFiches(toutDeSuite);
      await this.garderLeModele(toutDeSuite);
      await this.garderLesImages(exercices, toutDeSuite);
      return true;
    } catch {
      this.derniereTournee = 0;
      return false;
    } finally {
      this.enCours.set(false);
    }
  }

  private tourneeUtile(): boolean {
    const changees = this.memoire.seancesChangeesLe() > this.derniereTournee;
    const recente = !changees && Date.now() - this.derniereTournee < ENTRE_DEUX_TOURNEES_MS;
    return !recente && !this.reseau.horsLigne() && !estImmersif(this.navigation.url());
  }

  private async garderLesSeances(toutDeSuite: boolean): Promise<Set<number | null>> {
    const depart = Date.now();
    this.catalogue.charger();
    const athlete = this.auth.getUsername()!;
    const [preparees, propositions] = await Promise.all([
      lastValueFrom(this.api.getSeancesPreparees()),
      lastValueFrom(this.api.getPropositions()),
    ]);
    const proposees = [...preparees, ...propositions];
    const empreinte = JSON.stringify(proposees);
    const seances = proposees.slice(0, SEANCES_GARDEES);
    const exercices = new Set(
      seances.flatMap((seance) =>
        seance.exercices.map(({ exerciceDefinitionId }) => exerciceDefinitionId),
      ),
    );
    if (!toutDeSuite && this.seancesFraiches(empreinte)) return exercices;
    await this.toutLire([
      this.api.getSalles(),
      ...seances.map(({ id }) => this.api.getProgrammeById(athlete, String(id))),
      ...[...exercices].filter((id) => id !== null).map((id) => this.api.getPassagePrecedent(id)),
    ]);
    if (this.reseau.horsLigne()) throw new Error('Réseau perdu');
    await this.noter({ seances: seances.length, seancesLe: depart, empreinte });
    return exercices;
  }

  private seancesFraiches(empreinte: string): boolean {
    const { seancesLe, empreinte: ancienne } = this.carnet();
    const changees = this.memoire.seancesChangeesLe() > seancesLe || empreinte !== ancienne;
    return !changees && Date.now() - seancesLe < SEANCES_FRAICHES_MS;
  }

  // WHY: chaque lecture passe par l'intercepteur, qui garde la réponse. Il n'y a rien à en faire ici.
  private async toutLire(lectures: Observable<unknown>[]): Promise<void> {
    await firstValueFrom(
      from(lectures).pipe(
        mergeMap((lecture) => lecture.pipe(catchError(() => of(null))), LECTURES_DE_FRONT),
        defaultIfEmpty(null),
        last(),
      ),
    );
  }

  private async garderLesFiches(toutDeSuite: boolean): Promise<void> {
    const fraiches = Date.now() - this.carnet().fichesLe < FICHES_FRAICHES_MS;
    if (!toutDeSuite && (fraiches || connexionComptee())) return;
    const depart = Date.now();
    const athlete = this.auth.getUsername();
    const fiches = await firstValueFrom(this.api.getFiches());
    const parCle = new Map(
      fiches.map((fiche) => [cleDeMemoire(athlete, this.api.adresseDeLaFiche(fiche.id)), fiche]),
    );
    if (await this.memoire.garderTout(parCle, depart)) {
      await this.noter({ fiches: fiches.length, fichesLe: depart });
    }
  }

  private async garderLeModele(toutDeSuite: boolean): Promise<void> {
    if (this.modele() || (!toutDeSuite && connexionComptee())) return;
    if (!(await this.gardienEnPlace())) return;
    await Promise.all(this.modeleAGarder().map(async (fichier) => (await fetch(fichier)).blob()));
    await this.demanderDeLaPlaceDurable(toutDeSuite);
    this.modele.set(await this.modeleGarde());
  }

  private async garderLesImages(
    exercices: Set<number | null>,
    toutDeSuite: boolean,
  ): Promise<void> {
    if (estNatif() || (!toutDeSuite && connexionComptee())) return;
    if (!(await this.gardienEnPlace())) return;
    const catalogue = await lastValueFrom(this.api.getCatalogue());
    const statue = this.affichee.statue();
    const images = new Set(
      catalogue
        .filter(({ id }) => exercices.has(id))
        .map((exercice) => imageDeLaPose(exercice, statue)),
    );
    await this.toutLire(
      [...images].filter((image) => image !== null).map((image) => defer(() => fetch(image))),
    );
  }

  private modeleAGarder(): string[] {
    return fichiersDuModele(this.affichee.statue());
  }

  private async modeleGarde(): Promise<boolean> {
    if (estNatif()) return true;
    if (!('caches' in window)) return false;
    try {
      const gardes = await Promise.all(
        this.modeleAGarder().map((fichier) => caches.match(fichier)),
      );
      return gardes.every(Boolean);
    } catch {
      return false;
    }
  }

  // WHY: un fichier lu avant que le service worker ne prenne la page en main ne passe pas par lui,
  // et n'est donc pas gardé. À la toute première visite il lui faut jusqu'à trente secondes.
  private async gardienEnPlace(): Promise<boolean> {
    if (!this.versions.isEnabled) return false;
    const arrive = new Promise<void>((suite) =>
      navigator.serviceWorker.addEventListener('controllerchange', () => suite(), { once: true }),
    );
    if (!navigator.serviceWorker.controller) {
      await Promise.race([arrive, patienter(PATIENCE_DU_GARDIEN_MS)]);
    }
    return navigator.serviceWorker.controller !== null;
  }

  // WHY: sans cet accord le navigateur peut tout effacer quand le disque se remplit. Firefox pose la
  // question à l'écran, on ne la déclenche donc que dans l'app installée ou sur un geste voulu.
  private async demanderDeLaPlaceDurable(toutDeSuite: boolean): Promise<void> {
    const installee = matchMedia('(display-mode: standalone)').matches;
    if (!installee && !toutDeSuite) return;
    await navigator.storage?.persist?.().catch(() => false);
  }

  private async noter(changement: Partial<Carnet>): Promise<void> {
    this.carnet.update((carnet) => ({ ...carnet, ...changement }));
    await this.memoire.garder(this.cleDuCarnet(), this.carnet(), Date.now());
  }

  private cleDuCarnet(): string {
    return cleDeMemoire(this.auth.getUsername(), 'provisions');
  }
}
