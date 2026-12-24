import { Component, DOCUMENT, Inject, OnInit, computed, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCheck, phosphorProhibit } from '@ng-icons/phosphor-icons/regular';
import { AuthService } from '../../service/auth.service';
import { ChironApi, ClientAssistant } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { OptionSegment, Segments } from '../ui/segments/segments';

type Acces = 'complet' | 'lecture';

const ACCES: OptionSegment[] = [
  { valeur: 'complet', cle: 'autoriser.complet' },
  { valeur: 'lecture', cle: 'autoriser.lectureSeule' },
];

const DROITS = [
  { cle: 'autoriser.lire', ecrit: false },
  { cle: 'autoriser.repas', ecrit: true },
  { cle: 'autoriser.programmes', ecrit: true },
];

@Component({
  selector: 'app-autoriser',
  imports: [Bouton, Etat, NgIcon, Segments, TranslatePipe],
  providers: [provideIcons({ phosphorCheck, phosphorProhibit })],
  templateUrl: './autoriser.html',
})
export class Autoriser implements OnInit {
  readonly client_id = input<string>();
  readonly redirect_uri = input<string>();
  readonly code_challenge = input<string>();
  readonly code_challenge_method = input<string>();
  readonly state = input<string>();

  protected readonly choix = ACCES;
  protected readonly acces = signal<Acces>('complet');
  protected readonly lectureSeule = computed(() => this.acces() === 'lecture');
  protected readonly droits = computed(() =>
    DROITS.map(({ cle, ecrit }) => ({ cle, accorde: !ecrit || !this.lectureSeule() })),
  );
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
        lectureSeule: this.lectureSeule(),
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
