import { Injectable, effect, signal, untracked } from '@angular/core';
import { Observable } from 'rxjs';
import { exercicesSuivis } from '../shared/suivi-seance';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi, OrdreSeance, SeanceSuivie } from './chiron-api';

const CLE_SUIVIE = 'chiron.seanceSuivie';
const CLE_ORDRES = 'chiron.ordresAppliques';
const ORDRES_RETENUS = 50;
const REGROUPEMENT_MS = 800;
const RELEVE_MS = 5000;

// WHY: la séance ouverte ne vit que sur le téléphone. Une copie part au serveur à chaque changement pour
// que le coach et les assistants la voient ; leurs changements reviennent sous forme d'ordres à relever.
@Injectable({ providedIn: 'root' })
export class SuiviSeanceService {
  readonly ordres = signal<OrdreSeance[]>([]);
  readonly affiche = signal<number | null>(null);
  readonly salleId = signal<number | null>(null);

  private assistantRelie = false;
  private touchee = false;
  private envoyee = '';
  private enVol = false;
  private aRefaire = false;
  private regroupement: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private memoire: ActiveSessionService,
    private api: ChironApi,
    private auth: AuthService,
  ) {
    effect(() => {
      this.affiche();
      this.salleId();
      if (!this.memoire.revision()) return;
      this.touchee = true;
      untracked(() => this.synchroniserBientot());
    });
  }

  init(): void {
    this.synchroniser();
  }

  suivre(): () => void {
    this.touchee = true;
    this.envoyee = '';
    const revenir = () => {
      this.synchroniser();
      this.chercherUnAssistant();
      this.relever();
    };
    const minuterie = setInterval(() => {
      if (document.hidden) return;
      this.synchroniser();
      if (this.assistantRelie) this.relever();
    }, RELEVE_MS);
    const basculer = () => (document.hidden ? this.synchroniser() : revenir());
    document.addEventListener('visibilitychange', basculer);
    revenir();
    return () => {
      clearInterval(minuterie);
      document.removeEventListener('visibilitychange', basculer);
      this.synchroniser();
    };
  }

  relever(): void {
    const cle = this.memoire.cle();
    if (!cle || !this.auth.getUsername()) return;
    this.api.getOrdresDeSeance(cle).subscribe({
      next: (ordres) => {
        if (cle !== this.memoire.cle()) return;
        const appliques = this.appliques();
        ordres
          .filter(({ id }) => appliques.includes(id))
          .forEach(({ id }) => this.accuser(id, true));
        this.ordres.set(ordres.filter(({ id }) => !appliques.includes(id)));
      },
      error: () => undefined,
    });
  }

  conclure(id: number, applique: boolean): void {
    if (applique) this.retenir(CLE_ORDRES, [...this.appliques(), id].slice(-ORDRES_RETENUS));
    this.ordres.update((ordres) => ordres.filter((ordre) => ordre.id !== id));
    this.accuser(id, applique);
  }

  private accuser(id: number, applique: boolean): void {
    this.api.conclureLOrdre(id, applique).subscribe({ error: () => undefined });
  }

  private chercherUnAssistant(): void {
    if (!this.auth.getUsername()) return;
    this.api.getAssistantsConnectes().subscribe({
      next: (assistants) => (this.assistantRelie = assistants.length > 0),
      error: () => undefined,
    });
  }

  private synchroniserBientot(): void {
    if (this.regroupement !== null) clearTimeout(this.regroupement);
    this.regroupement = setTimeout(() => this.synchroniser(), REGROUPEMENT_MS);
  }

  // WHY: deux envois en vol peuvent arriver dans le désordre, et la séance reculerait pour l'assistant.
  // Un seul part à la fois ; ce qui a changé entre-temps part ensuite.
  private synchroniser(): void {
    if (this.regroupement !== null) clearTimeout(this.regroupement);
    this.regroupement = null;
    if (this.enVol) {
      this.aRefaire = true;
      return;
    }
    const envoi = this.prochainEnvoi();
    if (!envoi) return;
    this.enVol = true;
    envoi.requete.subscribe({
      next: () => {
        envoi.reussi();
        this.enVol = false;
        this.synchroniser();
      },
      error: () => {
        this.enVol = false;
        if (this.aRefaire) this.synchroniserBientot();
        this.aRefaire = false;
      },
    });
  }

  private prochainEnvoi(): { requete: Observable<void>; reussi: () => void } | null {
    if (!this.auth.getUsername()) return null;
    const suivie = this.lire<string>(CLE_SUIVIE);
    const cle = this.memoire.cle();
    if (suivie && suivie !== cle) {
      return {
        requete: this.api.oublierLaSeance(suivie),
        reussi: () => this.retenir(CLE_SUIVIE, null),
      };
    }
    if (!cle || !this.touchee) return null;
    const seance = this.decrire(cle);
    const contenu = JSON.stringify(seance);
    if (contenu === this.envoyee) return null;
    this.retenir(CLE_SUIVIE, cle);
    return {
      requete: this.api.suivreLaSeance(seance),
      reussi: () => (this.envoyee = contenu),
    };
  }

  private decrire(cle: string): SeanceSuivie {
    return {
      cle,
      titre: this.memoire.titre(),
      commenceeLe: this.memoire.startedAt(),
      salleId: this.salleId(),
      courant: this.affiche(),
      exercices: exercicesSuivis(this.memoire.exercices()),
    };
  }

  private appliques(): number[] {
    return this.lire<number[]>(CLE_ORDRES) ?? [];
  }

  private lire<T>(cle: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(cle) ?? 'null') as T | null;
    } catch {
      return null;
    }
  }

  private retenir(cle: string, valeur: unknown): void {
    try {
      if (valeur === null) localStorage.removeItem(cle);
      else localStorage.setItem(cle, JSON.stringify(valeur));
    } catch {
      return;
    }
  }
}
