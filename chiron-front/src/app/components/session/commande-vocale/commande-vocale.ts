import { Component, OnDestroy, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorMicrophone, phosphorStop } from '@ng-icons/phosphor-icons/regular';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { ReconnaissanceVocale, creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { TranslatePipe } from '../../../service/translate.pipe';
import { corrigerVocabulaire } from '../../../util/vocabulaire-vocal';
import { Voix, creerVoix } from '../../../util/voix';
import { Bouton } from '../../ui/bouton/bouton';

type EtatVocal = 'repos' | 'ecoute' | 'envoi' | 'reponse' | 'erreur';

const DELAI_ECOUTE_MS = 12_000;

@Component({
  selector: 'app-commande-vocale',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorMicrophone, phosphorStop })],
  templateUrl: './commande-vocale.html',
  host: { class: 'block' },
})
export class CommandeVocale implements OnDestroy {
  readonly seanceId = input.required<number>();
  readonly comprise = output<void>();

  protected readonly etat = signal<EtatVocal>('repos');
  protected readonly texte = signal('');

  private readonly reconnaissance: ReconnaissanceVocale = creerReconnaissance();
  private conversation: number | null = null;
  private voix: Voix | null = null;
  private garde: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
  ) {}

  ngOnDestroy(): void {
    this.desarmer();
    this.reconnaissance.arreter();
  }

  protected async basculer(): Promise<void> {
    if (this.etat() === 'ecoute') {
      this.desarmer();
      this.reconnaissance.arreter();
      this.etat.set('repos');
      return;
    }
    if (!(await this.reconnaissance.disponible())) {
      this.echouer(this.i18n.t('session.noMic'));
      return;
    }
    this.etat.set('ecoute');
    this.texte.set('');
    this.armer();
    this.reconnaissance.demarrer(this.locale(), {
      partiel: (texte) => this.texte.set(texte),
      final: (texte) => {
        this.desarmer();
        this.envoyer(corrigerVocabulaire(texte));
      },
      erreur: (raison) => this.echouer(this.i18n.t('session.micError', { error: raison })),
    });
  }

  // WHY: certains moteurs vocaux ne rendent jamais rien, ni texte ni erreur. Sans ce délai, le
  // bouton resterait sur « Écoute » indéfiniment.
  private armer(): void {
    this.desarmer();
    this.garde = setTimeout(() => {
      this.reconnaissance.arreter();
      this.echouer(this.i18n.t('session.voiceSilent'));
    }, DELAI_ECOUTE_MS);
  }

  private desarmer(): void {
    if (this.garde !== null) clearTimeout(this.garde);
    this.garde = null;
  }

  private envoyer(message: string): void {
    if (!message.trim()) {
      this.echouer(this.i18n.t('session.voiceSilent'));
      return;
    }
    this.texte.set(message);
    this.etat.set('envoi');
    this.api.sendMessage(message, this.conversation, this.i18n.lang(), this.seanceId()).subscribe({
      next: (reponse) => {
        this.conversation = reponse?.conversationId ?? this.conversation;
        this.etat.set('reponse');
        if (reponse?.reply) this.dire(reponse.reply);
        this.comprise.emit();
      },
      error: (erreur: unknown) => this.echouer(this.messageDErreur(erreur)),
    });
  }

  private dire(reponse: string): void {
    this.texte.set(reponse);
    this.voix ??= creerVoix(this.locale());
    this.voix?.parler(reponse);
  }

  private echouer(message: string): void {
    this.desarmer();
    this.etat.set('erreur');
    this.texte.set(message);
  }

  private messageDErreur(erreur: unknown): string {
    const statut = (erreur as { status?: number })?.status ?? -1;
    if (statut === 0) return this.i18n.t('session.coachOffline');
    if (statut === 503) return this.i18n.t('session.coachUnavailable');
    if (statut === 401 || statut === 403) return this.i18n.t('session.coachExpired');
    return this.i18n.t('session.coachError', { statut });
  }

  private locale(): string {
    return this.i18n.lang() === 'en' ? 'en-US' : 'fr-FR';
  }
}
