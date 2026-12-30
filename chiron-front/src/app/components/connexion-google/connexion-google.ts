import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, finalize, timeout } from 'rxjs';
import { AuthService } from '../../service/auth.service';
import { ChironApi, InscriptionGoogle, PreuveGoogle } from '../../service/chiron-api';
import { ConnexionGoogleService, DemandeGoogle } from '../../service/connexion-google.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { estUnePanneDeReseau } from '../../util/panne-reseau';
import { ressembleAUnEmail } from '../../util/pseudo';
import { LiensLegaux } from '../shared/liens-legaux/liens-legaux';
import { SceneConnexion } from '../shared/scene-connexion/scene-connexion';
import { Bouton } from '../ui/bouton/bouton';
import { Champ } from '../ui/champ/champ';
import { Saisie } from '../ui/champ/saisie';

type Etape = 'attente' | 'inscription' | 'rattachement' | 'echec';

const DELAI_MAX_MS = 20_000;
const REGLAGES = '/settings';
const MOTIFS_CONNUS = ['refus', 'expiree'];

@Component({
  selector: 'app-connexion-google',
  imports: [
    Bouton,
    Champ,
    FormsModule,
    RouterLink,
    Saisie,
    LiensLegaux,
    SceneConnexion,
    TranslatePipe,
  ],
  templateUrl: './connexion-google.html',
})
export class ConnexionGoogle implements OnInit {
  readonly code = input<string>();
  readonly erreur = input<string>();

  protected readonly etape = signal<Etape>('attente');
  protected readonly inscription = signal<InscriptionGoogle | null>(null);
  protected readonly message = signal('');
  protected readonly enCours = signal(false);
  protected readonly pseudo = signal('');
  protected readonly motDePasse = signal('');
  private readonly tentative = signal(false);
  private demande: DemandeGoogle | null = null;

  protected readonly manquePseudo = computed(() => {
    if (!this.tentative()) return '';
    if (!this.pseudo().trim()) return this.i18n.t('login.usernameRequired');
    const email = this.etape() === 'inscription' && ressembleAUnEmail(this.pseudo());
    return email ? this.i18n.t('login.usernameEmail') : '';
  });
  protected readonly manqueMotDePasse = computed(() =>
    this.tentative() && !this.motDePasse() ? this.i18n.t('login.passwordRequired') : '',
  );
  protected readonly aideDeRattachement = computed(() => {
    const inscription = this.inscription();
    if (inscription?.pseudoExistant) return 'google.rattachement.aideConnu';
    return inscription?.compteExistant
      ? 'google.rattachement.aideExistant'
      : 'google.rattachement.aide';
  });
  protected readonly exemple = computed(() => {
    const pseudo = this.inscription()?.pseudoPropose;
    return pseudo ? this.i18n.t('login.pseudoExemple', { pseudo }) : '';
  });
  protected readonly sortie = signal('/login');

  constructor(
    private chironApi: ChironApi,
    private authService: AuthService,
    private connexionGoogle: ConnexionGoogleService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.demande = this.connexionGoogle.demande();
    if (this.authService.isLoggedIn()) this.sortie.set(REGLAGES);
    if (this.erreur()) {
      const motif = this.erreur()!;
      this.echouer(`google.erreur.${MOTIFS_CONNUS.includes(motif) ? motif : 'echec'}`);
      return;
    }
    if (!this.demande || !this.code()) {
      // WHY: Android rend la dernière adresse ouverte à chaque rechargement de la page. Une connexion
      // déjà terminée repasse donc ici, et ce n'est pas une erreur.
      if (this.authService.isLoggedIn()) this.router.navigateByUrl('/', { replaceUrl: true });
      else this.echouer('google.erreur.expiree');
      return;
    }
    if (this.demande.intention === 'liaison') this.lier();
    else this.ouvrirSession();
  }

  protected choisir(etape: 'inscription' | 'rattachement'): void {
    this.etape.set(etape);
    this.message.set('');
    this.tentative.set(false);
    this.pseudo.set((etape === 'rattachement' && this.inscription()?.pseudoExistant) || '');
    this.motDePasse.set('');
  }

  protected creer(): void {
    this.tentative.set(true);
    if (this.manquePseudo()) return;
    this.envoyer(
      this.chironApi.inscrireAvecGoogle({ preuve: this.preuve(), username: this.pseudo().trim() }),
    );
  }

  protected rattacher(): void {
    this.tentative.set(true);
    if (this.manquePseudo() || this.manqueMotDePasse()) return;
    this.envoyer(
      this.chironApi.rattacherAGoogle({
        preuve: this.preuve(),
        username: this.pseudo().trim(),
        password: this.motDePasse(),
      }),
    );
  }

  private preuve(): PreuveGoogle {
    return { code: this.code()!, verificateur: this.demande!.verificateur };
  }

  private ouvrirSession(): void {
    this.chironApi
      .ouvrirSessionGoogle(this.preuve())
      .pipe(timeout(DELAI_MAX_MS))
      .subscribe({
        next: ({ token, inscription }) => {
          if (token) return this.entrer(token);
          this.inscription.set(inscription);
          this.choisir(inscription?.compteExistant ? 'rattachement' : 'inscription');
        },
        error: (erreur: unknown) => this.echouer(this.cleDErreur(erreur)),
      });
  }

  private lier(): void {
    if (!this.authService.isLoggedIn()) {
      this.echouer('google.erreur.deconnecte');
      return;
    }
    this.chironApi
      .lierGoogle(this.preuve())
      .pipe(timeout(DELAI_MAX_MS))
      .subscribe({
        next: () => {
          this.connexionGoogle.oublier();
          this.notifications.succes(this.i18n.t('google.lie'));
          this.router.navigateByUrl(REGLAGES, { replaceUrl: true });
        },
        error: (erreur: unknown) => this.echouer(this.cleDErreur(erreur)),
      });
  }

  private envoyer(requete: Observable<{ token: string }>): void {
    if (this.enCours()) return;
    this.enCours.set(true);
    this.message.set('');
    requete
      .pipe(
        timeout(DELAI_MAX_MS),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({
        next: ({ token }) => this.entrer(token),
        error: (erreur: unknown) => {
          const cle = this.cleDErreur(erreur);
          if (cle === 'google.erreur.expiree') this.echouer(cle);
          else this.message.set(this.i18n.t(cle));
        },
      });
  }

  private entrer(token: string): void {
    const retour = this.demande?.retour ?? '/';
    this.connexionGoogle.oublier();
    this.authService.saveToken(token);
    this.router.navigateByUrl(retour, { replaceUrl: true });
  }

  private echouer(cle: string): void {
    this.connexionGoogle.oublier();
    this.message.set(this.i18n.t(cle));
    this.etape.set('echec');
  }

  private cleDErreur(erreur: unknown): string {
    if (!(erreur instanceof HttpErrorResponse) || estUnePanneDeReseau(erreur)) {
      return 'login.networkError';
    }
    if (erreur.status === 400) return 'google.erreur.expiree';
    if (erreur.status === 401 || erreur.status === 403) {
      return this.demande?.intention === 'liaison' ? 'google.erreur.deconnecte' : 'login.badCreds';
    }
    if (erreur.status === 409) {
      return this.etape() === 'inscription' ? 'google.erreur.pseudoPris' : 'google.erreur.dejaLie';
    }
    return 'google.erreur.echec';
  }
}
