import { Injectable, computed, signal } from '@angular/core';
import { Observable, Subscription, forkJoin, map, of } from 'rxjs';
import { CatalogueService } from '../../../service/catalogue.service';
import {
  ActionSeance,
  ChironApi,
  CommandeComprise,
  ExerciceDefinitionDto,
  OrdreSeance,
} from '../../../service/chiron-api';
import { SuiviSeanceService } from '../../../service/suivi-seance.service';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import {
  RIEN_ENTENDU,
  ReconnaissanceVocale,
  creerReconnaissance,
} from '../../../service/reconnaissance-vocale';
import {
  Changement,
  ExerciceConnu,
  ExercicesConnus,
  proposer,
} from '../../../shared/commande-seance';
import { completer, reponseAttendue } from '../../../shared/discussion';
import { ExerciceForm, SerieForm } from '../../../shared/exercise-forms';
import { cleUnique } from '../../../shared/nutrition';
import { passageEnSalle } from '../../../shared/passage-en-salle';
import { decrireLaSeance, estFini, placerApresLeBloc } from '../../../shared/seance-active';
import { resituer } from '../../../shared/suivi-seance';
import { cleUnitePoids } from '../../../shared/soulevement';
import { CommandeLocale, lireCommande } from '../../../util/commande-serie';
import { cleDePanneIa } from '../../../util/panne-reseau';
import { Phrases, aVoixHaute } from '../../../util/phrases';
import { Voix, creerVoix } from '../../../util/voix';
import { SeanceEnCours } from '../seance-en-cours';

export type EtapeDeCommande = 'ecoute' | 'texte' | 'envoi' | 'proposition' | 'reponse' | 'applique';

const SILENCE_MAX_MS = 12_000;
const MICRO_INTERDIT = ['not-allowed', 'permission', 'micro-refuse'];
const RIEN_DIT: ActionSeance = {
  type: 'AJOUTER_SERIES',
  cible: null,
  avec: null,
  lien: null,
  definitionId: null,
  nom: '',
  serie: null,
  nombre: null,
  poids: null,
  reps: null,
  faite: false,
  douteux: false,
};

@Injectable()
export class CommandeSeance {
  readonly etape = signal<EtapeDeCommande>('texte');
  readonly texte = signal('');
  readonly catalogueLu = computed(() => this.catalogue.exercices().etat !== 'attente');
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
  private marcheArriere: (() => boolean) | null = null;
  private notification: number | null = null;
  private ordreEnCours: number | null = null;

  constructor(
    private seance: SeanceEnCours,
    private api: ChironApi,
    private catalogue: CatalogueService,
    private notifications: NotificationService,
    private i18n: I18nService,
    private suivi: SuiviSeanceService,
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
            : this.i18n.t(
                MICRO_INTERDIT.includes(raison)
                  ? 'course.micError.permission'
                  : 'course.micError.autre',
              ),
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
    if (this.faireSansReseau(phrase)) return;
    this.etape.set('envoi');
    this.demande = this.api
      .comprendreLaCommande({
        phrase,
        courant: this.seance.rang() < 0 ? null : this.seance.rang() + 1,
        exercices: this.seance
          .exercices()
          .map(({ nom, blockId, blockType, series, definitionId }) => ({
            nom,
            blockId: blockId ?? null,
            blockType: blockType ?? null,
            series: series.map(({ poids, reps, faite }) => ({ poids, reps, faite: !!faite })),
            definitionId: definitionId ?? null,
          })),
        conseil: this.conseil(),
        langue: this.i18n.lang(),
        salleId: this.seance.salleId(),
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
    const { exercices, changements } = this.proposition();
    this.installer(exercices, this.resumer(changements));
    this.etape.set('applique');
  }

  ajouterEnProchain(definitionId: number): void {
    const action: ActionSeance = { ...RIEN_DIT, type: 'AJOUTER_EXERCICE', definitionId };
    this.connaitre([action]).subscribe((connus) => {
      const { exercices, changements } = proposer(this.seance.exercices(), [action], connus);
      const nouveau = exercices.at(-1)!;
      const courant = this.seance.courant();
      this.installer(
        courant ? placerApresLeBloc(exercices, nouveau, courant.id) : exercices,
        this.resumer(changements),
      );
      if (!courant || estFini(courant)) this.seance.aller(nouveau.id);
    });
  }

  // WHY: le même ordre revient à chaque relève tant que le serveur n'a pas reçu l'accusé. Sans ce verrou,
  // une réponse lente le ferait appliquer deux fois.
  suivreLOrdre(ordre: OrdreSeance): void {
    if (this.ordreEnCours !== null) return;
    this.ordreEnCours = ordre.id;
    this.connaitre(ordre.actions).subscribe((connus) => {
      const actions = resituer(ordre, this.seance.exercices());
      if (actions) {
        const { exercices, changements } = proposer(this.seance.exercices(), actions, connus);
        if (changements.length) {
          this.installer(
            exercices,
            this.i18n.t('suivi.recu', { resume: this.resumer(changements) }),
          );
        }
      }
      this.ordreEnCours = null;
      this.suivi.conclure(ordre.id, actions !== null);
    });
  }

  charge({ exercice }: Changement, serie: SerieForm, nombre = 1): string {
    const reps = `${nombre > 1 ? `${nombre} × ` : ''}${serie.reps ?? 0} ${this.i18n.t('execution.reps')}`;
    if (!serie.poids) return reps;
    const fiche = this.catalogue.parId().get(exercice.definitionId ?? 0) ?? null;
    const poids = new Intl.NumberFormat(this.i18n.lang(), { maximumFractionDigits: 2 });
    return this.i18n.t('dicter.charge', {
      reps,
      poids: poids.format(serie.poids),
      unite: this.i18n.t(cleUnitePoids(exercice, fiche)),
    });
  }

  suspendre(): void {
    this.arreterLeMicro();
    this.demande?.unsubscribe();
    this.voix?.taire();
    if (this.etape() === 'ecoute' || this.etape() === 'envoi') this.etape.set('texte');
  }

  private faireSansReseau(phrase: string): boolean {
    const exercice = this.seance.courant();
    const derniere = exercice?.series.filter(({ faite }) => faite).at(-1) ?? null;
    const commande = lireCommande(phrase, derniere);
    if (!commande) return false;
    if (commande.nature === 'annuler') return this.annulerLaDerniere();
    const compteDesReps = exercice && !exercice.cardioType && !exercice.wodType;
    if (!compteDesReps || (commande.nature === 'correction' && !derniere)) return false;
    this.connus.set(new Map());
    this.actions.set([this.actionDe(commande)]);
    if (!this.proposition().changements.length) return false;
    this.appliquer();
    return true;
  }

  private actionDe(commande: Exclude<CommandeLocale, { nature: 'annuler' }>): ActionSeance {
    const { poids, reps } = commande;
    const dite = { ...RIEN_DIT, cible: this.seance.rang() + 1, poids, reps };
    return commande.nature === 'faites'
      ? { ...dite, nombre: commande.nombre, faite: true }
      : { ...dite, type: 'CORRIGER_SERIE' };
  }

  private annulerLaDerniere(): boolean {
    if (!this.marcheArriere) return false;
    this.revenirEnArriere(this.marcheArriere);
    this.etape.set('applique');
    return true;
  }

  private installer(exercices: ExerciceForm[], texte: string): void {
    const annuler = this.seance.appliquerLaCommande(exercices);
    this.marcheArriere = annuler;
    this.oublierLaNotification();
    this.notification = this.notifications.succes(texte, {
      libelle: this.i18n.t('common.cancel'),
      executer: () => this.revenirEnArriere(annuler),
    });
  }

  private oublierLaNotification(): void {
    if (this.notification !== null) this.notifications.fermer(this.notification);
    this.notification = null;
  }

  private revenirEnArriere(annuler: () => boolean): void {
    this.oublierLaNotification();
    this.marcheArriere = null;
    this.notifications.info(this.i18n.t(annuler() ? 'dicter.annule' : 'dicter.tropTard'));
  }

  private resumer(changements: Changement[]): string {
    const [changement, ...autres] = changements;
    if (autres.length) {
      const noms = changements.map(({ exercice }) => exercice.nom).join(', ');
      return this.i18n.t('dicter.appliqueA', { noms });
    }
    if (changement.nature === 'retrait') {
      return this.i18n.t('dicter.retireNom', { nom: changement.exercice.nom });
    }
    const series = changement.series
      .filter(({ nature }) => nature !== 'retrait')
      .map(({ serie, nombre }) => this.charge(changement, serie, nombre));
    if (!series.length) return this.i18n.t('dicter.appliqueA', { noms: changement.exercice.nom });
    return this.i18n.t('dicter.note', { nom: changement.exercice.nom, series: series.join(', ') });
  }

  private conseil(): string | null {
    const conseil = this.seance.conseil();
    if (!conseil) return null;
    const poids = new Intl.NumberFormat(this.i18n.lang()).format(conseil.poids);
    const raison = this.i18n.t(`conseil.${conseil.raison}`, { reps: conseil.repsFaites });
    return `${raison} ${this.i18n.t('conseil.passer', { poids })}, ${conseil.reps} reps.`;
  }

  private recevoir(phrase: string, { question, reponse, actions }: CommandeComprise): void {
    if (question) {
      if (reponse) this.repondre(reponse);
      else this.demanderAuCoach(phrase);
      return;
    }
    if (!actions.length) {
      this.revenirAuTexte(this.i18n.t('dicter.pasCompris'));
      return;
    }
    this.demande = this.connaitre(actions).subscribe((connus) => {
      this.connus.set(connus);
      this.actions.set(actions);
      if (!this.proposition().changements.length) this.revenirAuTexte(this.i18n.t('dicter.rien'));
      else if (this.estSansRisque()) this.appliquer();
      else this.etape.set('proposition');
    });
  }

  // WHY: tout s'applique tout de suite et s'annule d'un geste. Seuls passent par un accord un retrait,
  // qui ferait disparaître du travail, et un exercice que le modèle a peut-être mal reconnu.
  private estSansRisque(): boolean {
    const surs = this.actions().every(
      ({ type, douteux }) => !douteux && !type.startsWith('RETIRER'),
    );
    return (
      surs &&
      this.proposition().changements.every(
        ({ nature, exercice }) => nature !== 'ajout' || exercice.definitionId,
      )
    );
  }

  private connaitre(actions: ActionSeance[]): Observable<ExercicesConnus> {
    const fiches = actions.flatMap(
      ({ definitionId }) => this.catalogue.parId().get(definitionId ?? 0) ?? [],
    );
    if (!fiches.length) return of(new Map());
    return forkJoin(
      fiches.map((fiche) =>
        this.seance.passageDe(fiche.id).pipe(
          map((passage): [number, ExerciceConnu] => [
            fiche.id,
            {
              fiche,
              passage: passageEnSalle(passage, this.seance.salleId()).depart,
              nom: this.i18n.pick(fiche.nomFr, fiche.nomEn),
            },
          ]),
        ),
      ),
    ).pipe(map((connus) => new Map(connus)));
  }

  private repondre(texte: string): void {
    const dite = aVoixHaute(texte);
    this.reponse.set(dite);
    this.etape.set('reponse');
    this.parler().interrompreEtParler(dite);
  }

  private demanderAuCoach(phrase: string): void {
    const phrases = new Phrases();
    const lire = (dites: string[]) => dites.forEach((dite) => this.parler().parler(dite));
    let recue = reponseAttendue();
    this.voix?.taire();
    this.demande = this.api
      .parlerAuCoach({
        message: phrase,
        conversationId: this.conversation,
        language: this.i18n.lang(),
        cle: cleUnique(),
        seance: decrireLaSeance(
          this.seance.exercices(),
          this.seance.courant()?.nom ?? null,
          this.conseil(),
        ),
      })
      .subscribe({
        next: (evenement) => {
          if (evenement.nature === 'erreur') {
            this.voix?.taire();
            this.revenirAuTexte(this.phraseDErreur(evenement.statut));
            return;
          }
          const rienDit = !recue.texte;
          recue = completer(recue, evenement);
          if (evenement.nature === 'texte') lire(phrases.ajouter(evenement.morceau));
          if (evenement.nature === 'fin') {
            this.conversation = evenement.reponse.conversationId;
            this.suivi.relever();
            lire(rienDit ? [aVoixHaute(recue.texte)] : phrases.finir());
          }
          if (!recue.texte) return;
          this.reponse.set(recue.texte.replace(/[*#>`]/g, '').trim());
          this.etape.set('reponse');
        },
        error: (erreur: unknown) => {
          this.voix?.taire();
          this.revenirAuTexte(this.messageDErreur(erreur));
        },
      });
  }

  private parler(): Voix {
    return (this.voix ??= creerVoix(this.locale()));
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
    return this.i18n.t(cleDePanneIa(statut), { statut });
  }

  private locale(): string {
    return this.i18n.lang() === 'en' ? 'en-US' : 'fr-FR';
  }
}
