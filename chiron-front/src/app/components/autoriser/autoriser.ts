import { Component, DOCUMENT, Inject, OnInit, computed, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCheck } from '@ng-icons/phosphor-icons/regular';
import { AuthService } from '../../service/auth.service';
import { ChironApi, ClientAssistant } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';

@Component({
  selector: 'app-autoriser',
  imports: [Bouton, Etat, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCheck })],
  templateUrl: './autoriser.html',
})
export class Autoriser implements OnInit {
  readonly client_id = input<string>();
  readonly redirect_uri = input<string>();
  readonly code_challenge = input<string>();
  readonly code_challenge_method = input<string>();
  readonly state = input<string>();

  protected readonly droits = ['autoriser.lire', 'autoriser.repas', 'autoriser.programmes'];
  protected readonly client = signal<Chargement<ClientAssistant>>(EN_ATTENTE);
  protected readonly envoi = signal(false);
  protected readonly compte = computed(() => this.auth.getUsername() ?? '');

  constructor(
    private api: ChironApi,
    private auth: AuthService,
    private i18n: I18nService,
    private notifications: NotificationService,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  ngOnInit(): void {
    const clientId = this.client_id();
    const redirection = this.redirect_uri();
    if (!clientId || !redirection || !this.code_challenge()) {
      this.client.set({ etat: 'echec' });
      return;
    }
    suivre(this.api.getClientAssistant(clientId, redirection), this.client);
  }

  protected repondre(accordee: boolean): void {
    this.envoi.set(true);
    this.api
      .repondreAUnAssistant({
        clientId: this.client_id()!,
        redirection: this.redirect_uri()!,
        defi: this.code_challenge()!,
        methode: this.code_challenge_method() ?? 'plain',
        etat: this.state() ?? null,
        accordee,
      })
      .subscribe({
        next: ({ url }) => this.document.defaultView?.location.assign(url),
        error: () => {
          this.envoi.set(false);
          this.notifications.erreur(this.i18n.t('autoriser.echec'));
        },
      });
  }
}
