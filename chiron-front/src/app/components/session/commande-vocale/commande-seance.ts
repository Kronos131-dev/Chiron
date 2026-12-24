import { Injectable, computed, signal } from '@angular/core';
import { Observable, Subscription, forkJoin, map, of } from 'rxjs';
import { CatalogueService } from '../../../service/catalogue.service';
import {
  ActionSeance,
  ChironApi,
  CommandeComprise,
  ExerciceDefinitionDto,
} from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { ReconnaissanceVocale, creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { ExerciceConnu, ExercicesConnus, proposer } from '../../../shared/commande-seance';
import { cleUnique } from '../../../shared/nutrition';
import { decrireLaSeance } from '../../../shared/seance-active';
import { Voix, creerVoix } from '../../../util/voix';
import { SeanceEnCours } from '../seance-en-cours';

export type EtapeDeCommande = 'ecoute' | 'texte' | 'envoi' | 'proposition' | 'reponse';

const SILENCE_MAX_MS = 12_000;
const RIEN_ENTENDU = ['no-speech', 'aborted'];

@Injectable()
export class CommandeSeance {
  readonly etape = signal<EtapeDeCommande>('texte');
  readonly texte = signal('');
  readonly alerte = signal<string | null>(null);
  readonly reponse = signal('');
  readonly actions = signal<ActionSeance[]>([]);
  readonly proposition = computed(() =>
    proposer(this.seance.exercices(), this.actions(), this.connus()),
  );

  private readonly connus = signal<ExercicesConnus>(new Map());
  private readonly reconnaissance: ReconnaissanceVocale = creerReconnaissance();
  private conversation: number | null = null;
  private voix: Voix | null = null;
  private silence: ReturnType<typeof setTimeout> | null = null;
  private demande: Subscription | null = null;

  constructor(
    private seance: SeanceEnCours,
    private api: ChironApi,
    private catalogue: CatalogueService,
    private notifications: NotificationService,
    private i18n: I18nService,
  ) {}

  async ecouter(): Promise<void> {
    this.suspendre();
    this.alerte.set(null);
    this.texte.set('');
    this.etape.set('ecoute');
    if (!(await this.reconnaissance.disponible())) {
      this.revenirAuTexte(this.i18n.t('session.noMic'));
      return;
    }
    if (this.etape() !== 'ecoute') return;
    this.guetterLeSilence();
    this.reconnaissance.demarrer(this.locale(), {
      partiel: (texte) => this.entendre(texte),
      final: (texte) => {
        this.entendre(texte);
        this.finirDEcouter();
      },
      erreur: (raison) => {
        if (this.etape() !== 'ecoute') return;
        this.arreterLeMicro();
        this.revenirAuTexte(
          RIEN_ENTENDU.includes(raison)
            ? this.i18n.t('session.voiceSilent')
            : this.i18n.t('session.micError', { error: raison }),
        );
      },
    });
  }

  finirDEcouter(): void {
    if (this.etape() !== 'ecoute') return;
    this.arreterLeMicro();
    this.comprendre();
  }

  modifierLaPhrase(): void {
    this.alerte.set(null);
    this.etape.set('texte');
  }

  comprendre(): void {
    const phrase = this.texte().trim();
    if (!phrase) {
      this.revenirAuTexte(this.i18n.t('session.voiceSilent'));
      return;
    }
    this.alerte.set(null);
    this.etape.set('envoi');
    this.demande = this.api
      .comprendreLaCommande({
        phrase,
        courant: this.seance.rang() < 0 ? null : this.seance.rang() + 1,
        exercices: this.seance.exercices().map(({ nom, blockId, blockType, series }) => ({
          nom,
          blockId: blockId ?? null,
          blockType: blockType ?? null,
          series: series.map(({ poids, reps, faite }) => ({ poids, reps, faite: !!faite })),
        })),
      })
      .subscribe({
        next: (comprise) => this.recevoir(phrase, comprise),
        error: (erreur: unknown) => this.revenirAuTexte(this.messageDErreur(erreur)),
      });
  }

  changer(rang: number, definition: ExerciceDefinitionDto | null): void {
    const nom = definition && this.i18n.pick(definition.nomFr, definition.nomEn);
    const actions = this.actions().map((action, autre) =>
      autre === rang
        ? { ...action, definitionId: definition?.id ?? null, nom: nom ?? action.nom }
        : action,
    );
    this.demande = this.connaitre(actions).subscribe((connus) => {
      this.connus.set(connus);
      this.actions.set(actions);
    });
  }

  appliquer(): void {
    const annuler = this.seance.appliquerLaCommande(this.proposition().exercices);
    this.notifications.succes(this.i18n.t('dicter.applique'), {
      libelle: this.i18n.t('common.cancel'),
      executer: () =>
        this.notifications.info(this.i18n.t(annuler() ? 'dicter.annule' : 'dicter.tropTard')),
    });
  }

  suspendre(): void {
    this.arreterLeMicro();
    this.demande?.unsubscribe();
    this.voix?.taire();
    if (this.etape() === 'ecoute' || this.etape() === 'envoi') this.etape.set('texte');
  }

  private recevoir(phrase: string, { question, actions }: CommandeComprise): void {
    if (question) {
      this.demanderAuCoach(phrase);
      return;
    }
    if (!actions.length) {
      this.revenirAuTexte(this.i18n.t('dicter.pasCompris'));
      return;
    }
    this.demande = this.connaitre(actions).subscribe((connus) => {
      this.connus.set(connus);
      this.actions.set(actions);
      if (this.proposition().changements.length) this.etape.set('proposition');
      else this.revenirAuTexte(this.i18n.t('dicter.rien'));
    });
  }

  private connaitre(actions: ActionSeance[]): Observable<ExercicesConnus> {
    const fiches = actions.flatMap(
      ({ definitionId }) => this.catalogue.parId().get(definitionId ?? 0) ?? [],
    );
    if (!fiches.length) return of(new Map());
    return forkJoin(
      fiches.map((fiche) =>
        this.seance
          .passageDe(fiche.id)
          .pipe(
            map((passage): [number, ExerciceConnu] => [
              fiche.id,
              { fiche, passage, nom: this.i18n.pick(fiche.nomFr, fiche.nomEn) },
            ]),
          ),
      ),
    ).pipe(map((connus) => new Map(connus)));
  }

  private demanderAuCoach(phrase: string): void {
    this.demande = this.api
      .parlerAuCoach({
        message: phrase,
        conversationId: this.conversation,
        language: this.i18n.lang(),
        cle: cleUnique(),
        seance: decrireLaSeance(this.seance.exercices(), this.seance.courant()?.nom ?? null),
      })
      .subscribe({
        next: (evenement) => {
          if (evenement.nature === 'erreur')
            this.revenirAuTexte(this.phraseDErreur(evenement.statut));
          if (evenement.nature !== 'fin') return;
          this.conversation = evenement.reponse.conversationId;
          const reponse = evenement.reponse.reply.replaceAll('*', '');
          this.reponse.set(reponse);
          this.etape.set('reponse');
          this.voix ??= creerVoix(this.locale());
          this.voix.interrompreEtParler(reponse);
        },
        error: (erreur: unknown) => this.revenirAuTexte(this.messageDErreur(erreur)),
      });
  }

  private entendre(texte: string): void {
    if (this.etape() !== 'ecoute') return;
    this.texte.set(texte);
    this.guetterLeSilence();
  }

  // WHY: certains moteurs vocaux ne rendent jamais rien, ni texte ni erreur. Sans ce délai, la
  // feuille resterait à l'écoute indéfiniment.
  private guetterLeSilence(): void {
    this.oublierLeSilence();
    this.silence = setTimeout(() => this.finirDEcouter(), SILENCE_MAX_MS);
  }

  private oublierLeSilence(): void {
    if (this.silence !== null) clearTimeout(this.silence);
    this.silence = null;
  }

  private arreterLeMicro(): void {
    this.oublierLeSilence();
    this.reconnaissance.arreter();
  }

  private revenirAuTexte(alerte: string): void {
    this.alerte.set(alerte);
    this.etape.set('texte');
  }

  private messageDErreur(erreur: unknown): string {
    return this.phraseDErreur((erreur as { status?: number })?.status ?? -1);
  }

  private phraseDErreur(statut: number): string {
    if (statut === 0) return this.i18n.t('session.coachOffline');
    if (statut === 503) return this.i18n.t('session.coachUnavailable');
    if (statut === 401 || statut === 403) return this.i18n.t('session.coachExpired');
    return this.i18n.t('session.coachError', { statut });
  }

  private locale(): string {
    return this.i18n.lang() === 'en' ? 'en-US' : 'fr-FR';
  }
}
