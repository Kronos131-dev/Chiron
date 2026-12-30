import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  ActionCoach,
  DemandeAuCoach,
  EvenementCoach,
  MessageDeDiscussion,
  completer,
  messageDe,
  reponseAttendue,
} from '../shared/discussion';
import { cleUnique } from '../shared/nutrition';
import { decrireLaSeance } from '../shared/seance-active';
import { estHorsLigne } from '../util/panne-reseau';
import { ActiveSessionService } from './active-session.service';
import { AuthService } from './auth.service';
import { ChironApi, ConversationSummary } from './chiron-api';
import { I18nService } from './i18n.service';
import { NotificationService } from './notification.service';

export interface EchecDuCoach {
  demande: DemandeAuCoach;
  raison: 'chat.horsLigne' | 'chat.quota' | 'chat.error';
}

const HORS_LIGNE = 0;
const DONNEE_CHANGEE = 409;
const TROP_DE_DEMANDES = 429;

@Injectable({ providedIn: 'root' })
export class DiscussionService {
  readonly messages = signal<MessageDeDiscussion[]>([]);
  readonly conversations = signal<ConversationSummary[]>([]);
  readonly conversation = signal<number | null>(null);
  readonly echec = signal<EchecDuCoach | null>(null);
  readonly enCours = computed(() => this.demande() !== null);

  private readonly demande = signal<DemandeAuCoach | null>(null);
  private flux: Subscription | null = null;
  private athlete: string | null = null;

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private seance: ActiveSessionService,
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ouvrir(): void {
    const athlete = this.auth.getUsername();
    if (athlete !== this.athlete) this.nouvelle();
    this.athlete = athlete;
    this.lister();
  }

  nouvelle(): void {
    this.quitter();
    this.messages.set([]);
    this.conversation.set(null);
  }

  reprendre(id: number): void {
    this.api.getConversationMessages(id).subscribe({
      next: (messages) => {
        this.quitter();
        this.messages.set(
          messages.map(({ role, content, actions }) =>
            messageDe(role === 'AI' ? 'coach' : 'athlete', content, actions),
          ),
        );
        this.conversation.set(id);
      },
      error: () => this.notifications.erreur(this.i18n.t('chat.ouvertureImpossible')),
    });
  }

  supprimer(id: number): void {
    this.api.deleteConversation(id).subscribe({
      next: () => {
        if (this.conversation() === id) this.nouvelle();
        this.lister();
      },
      error: () => this.notifications.erreur(this.i18n.t('chat.suppressionImpossible')),
    });
  }

  envoyer(message: string): void {
    if (this.enCours() || !message.trim()) return;
    this.messages.update((messages) => [...messages, messageDe('athlete', message.trim())]);
    this.demander({
      message: message.trim(),
      conversationId: this.conversation(),
      language: this.i18n.lang(),
      cle: cleUnique(),
      ...this.seanceOuverte(),
    });
  }

  reessayer(): void {
    const echec = this.echec();
    if (echec && !this.enCours()) this.demander(echec.demande);
  }

  arreter(): void {
    const demande = this.demande();
    if (!demande) return;
    this.api.arreterLeCoach(demande.cle).subscribe({ error: () => this.quitter() });
  }

  annuler(action: ActionCoach): void {
    this.api.annulerAction(action.id).subscribe({
      next: (annulee) => this.remplacer(annulee),
      error: ({ status }: HttpErrorResponse) =>
        this.notifications.erreur(
          this.i18n.t(status === DONNEE_CHANGEE ? 'action.tropTard' : 'action.impossible'),
        ),
    });
  }

  // WHY: la clé ne change pas d'un essai à l'autre. Si le coach avait déjà répondu quand le réseau
  // est tombé, le serveur rend cette réponse au lieu d'enregistrer la série une seconde fois. C'est
  // aussi ce qui permet de se rebrancher seul quand le téléphone s'est verrouillé en pleine réponse.
  private demander(demande: DemandeAuCoach, rebranche = false): void {
    this.echec.set(null);
    this.demande.set(demande);
    this.messages.update((messages) => [
      ...messages.filter(({ enCours }) => !enCours),
      reponseAttendue(),
    ]);
    let recue = false;
    const rompre = (statut: number) => {
      if (recue && !rebranche && statut === HORS_LIGNE) this.demander(demande, true);
      else this.echouer(demande, statut);
    };
    this.flux = this.api.parlerAuCoach(demande).subscribe({
      next: (evenement) => {
        recue = true;
        this.recevoir(demande, evenement);
      },
      error: ({ status }: HttpErrorResponse) => rompre(status ?? HORS_LIGNE),
      complete: () => {
        if (this.demande() === demande) rompre(HORS_LIGNE);
      },
    });
  }

  private recevoir(demande: DemandeAuCoach, evenement: EvenementCoach): void {
    if (evenement.nature === 'erreur') {
      this.echouer(demande, evenement.statut);
      return;
    }
    if (evenement.nature === 'conversation') this.conversation.set(evenement.id);
    this.messages.update((messages) =>
      messages.map((message) => (message.enCours ? completer(message, evenement) : message)),
    );
    if (evenement.nature === 'fin') {
      this.conversation.set(evenement.reponse.conversationId);
      this.demande.set(null);
      this.lister();
    }
  }

  private echouer(demande: DemandeAuCoach, statut: number): void {
    this.demande.set(null);
    this.messages.update((messages) => messages.filter(({ enCours }) => !enCours));
    this.echec.set({ demande, raison: raisonDe(statut) });
  }

  private quitter(): void {
    this.flux?.unsubscribe();
    this.demande.set(null);
    this.echec.set(null);
    this.messages.update((messages) =>
      messages
        .filter(({ enCours, texte, actions }) => !enCours || texte || actions.length)
        .map((message) => ({ ...message, enCours: false, outil: null })),
    );
  }

  private remplacer(annulee: ActionCoach): void {
    this.messages.update((messages) =>
      messages.map((message) => ({
        ...message,
        actions: message.actions.map((action) => (action.id === annulee.id ? annulee : action)),
      })),
    );
  }

  // WHY: une séance ouverte vit dans le téléphone et ne part au serveur qu'à la fin. Sans cette
  // description, « 8 à 80 » dit au coach ouvrirait une seconde séance dans le carnet.
  private seanceOuverte(): Pick<DemandeAuCoach, 'seance'> {
    if (!this.seance.hasActiveSession()) return {};
    return { seance: decrireLaSeance(this.seance.exercices(), null) };
  }

  private lister(): void {
    this.api.listConversations().subscribe({
      next: (conversations) => this.conversations.set(conversations),
      error: () => undefined,
    });
  }
}

function raisonDe(statut: number): EchecDuCoach['raison'] {
  if (estHorsLigne(statut)) return 'chat.horsLigne';
  return statut === TROP_DE_DEMANDES ? 'chat.quota' : 'chat.error';
}
