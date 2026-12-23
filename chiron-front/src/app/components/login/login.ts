import { Component, OnInit, computed, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, timeout } from 'rxjs';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { BoutonGoogle } from '../shared/bouton-google/bouton-google';
import { LiensLegaux } from '../shared/liens-legaux/liens-legaux';
import { SceneConnexion } from '../shared/scene-connexion/scene-connexion';
import { Bouton } from '../ui/bouton/bouton';
import { Champ } from '../ui/champ/champ';
import { Saisie } from '../ui/champ/saisie';

export type ModeDeConnexion = 'connexion' | 'inscription' | 'oubli';

const DELAI_MAX_MS = 20_000;
const ARDEUR_AU_REPOS = 0.3;
const ARDEUR_PRETE = 0.8;

function memesMotsDePasse(groupe: AbstractControl): ValidationErrors | null {
  const { password, confirmPassword } = groupe.value;
  return password === confirmPassword ? null : { differents: true };
}

@Component({
  selector: 'app-login',
  imports: [
    Bouton,
    BoutonGoogle,
    Champ,
    FormsModule,
    ReactiveFormsModule,
    Saisie,
    LiensLegaux,
    SceneConnexion,
    TranslatePipe,
  ],
  templateUrl: './login.html',
})
export class Login implements OnInit {
  readonly retour = input<string>();
  readonly oubliDemande = input<string>(undefined, { alias: 'oubli' });

  protected readonly mode = signal<ModeDeConnexion>('connexion');
  protected readonly enCours = signal(false);
  protected readonly erreur = signal('');
  protected readonly lienEnvoye = signal(false);
  private readonly tentative = signal(false);

  protected readonly connexion = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: Validators.required }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  protected readonly inscription = new FormGroup(
    {
      username: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      password: new FormControl('', { nonNullable: true, validators: Validators.required }),
      confirmPassword: new FormControl('', { nonNullable: true }),
    },
    { validators: memesMotsDePasse },
  );

  protected readonly oubli = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  private readonly saisies = [
    toSignal(this.connexion.valueChanges),
    toSignal(this.inscription.valueChanges),
    toSignal(this.oubli.valueChanges),
  ];

  protected readonly manques = computed(() => {
    this.saisies.forEach((saisie) => saisie());
    if (!this.tentative()) return {} as Record<string, string>;
    const { username, password } =
      this.mode() === 'inscription' ? this.inscription.controls : this.connexion.controls;
    const { email, confirmPassword } = this.inscription.controls;
    const adresse = this.mode() === 'oubli' ? this.oubli : email;
    return {
      username: username.valid ? '' : this.i18n.t('login.usernameRequired'),
      password: password.valid ? '' : this.i18n.t('login.passwordRequired'),
      email: adresse.valid ? '' : this.i18n.t('login.emailInvalid'),
      confirmPassword:
        confirmPassword.value === password.value ? '' : this.i18n.t('login.passwordMismatch'),
    } as Record<string, string>;
  });

  protected readonly ardeur = computed(() => {
    this.saisies.forEach((saisie) => saisie());
    if (this.enCours()) return 1;
    const champs = this.champsDuMode();
    const remplis = champs.filter((champ) => champ.value).length;
    return ARDEUR_AU_REPOS + (ARDEUR_PRETE - ARDEUR_AU_REPOS) * (remplis / champs.length);
  });

  constructor(
    private authService: AuthService,
    private router: Router,
    private chironApi: ChironApi,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    if (this.oubliDemande()) this.mode.set('oubli');
  }

  private champsDuMode(): AbstractControl[] {
    if (this.mode() === 'oubli') return [this.oubli];
    const formulaire = this.mode() === 'inscription' ? this.inscription : this.connexion;
    return Object.values(formulaire.controls);
  }

  protected changerDeMode(mode: ModeDeConnexion): void {
    this.mode.set(mode);
    this.erreur.set('');
    this.tentative.set(false);
    this.lienEnvoye.set(false);
  }

  protected envoyer(): void {
    if (this.enCours()) return;
    this.tentative.set(true);
    this.erreur.set('');
    const inscription = this.mode() === 'inscription';
    const formulaire = inscription ? this.inscription : this.connexion;
    if (formulaire.invalid) return;

    const requete = inscription
      ? this.authService.register({
          ...this.inscription.getRawValue(),
          username: this.inscription.controls.username.value.trim(),
        })
      : this.authService.login(this.connexion.getRawValue());

    // WHY: une requête n'a pas de délai maximum. Un serveur qui accepte la connexion sans répondre
    // laisserait le bouton tourner sans fin ; le délai transforme l'attente en message.
    this.enCours.set(true);
    requete
      .pipe(
        timeout(DELAI_MAX_MS),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({
        next: () => this.router.navigateByUrl(this.destination()),
        error: (erreur: unknown) => this.erreur.set(this.messageDErreur(erreur)),
      });
  }

  protected demanderUnLien(): void {
    if (this.enCours()) return;
    this.tentative.set(true);
    if (this.oubli.invalid) return;

    // WHY: la réponse est la même que l'adresse soit connue ou non, sinon ce formulaire dirait à
    // n'importe qui quels emails ont un compte.
    const confirmer = () => this.lienEnvoye.set(true);
    this.enCours.set(true);
    this.chironApi
      .forgotPassword(this.oubli.value)
      .pipe(
        timeout(DELAI_MAX_MS),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({ next: confirmer, error: confirmer });
  }

  // WHY: l'adresse de retour vient de l'URL, donc de n'importe quel lien. Seul un chemin interne est
  // suivi : « //site.test » passerait pour un chemin alors qu'il quitte l'application.
  protected destination(): string {
    const retour = this.retour() ?? '/';
    return /^\/(?![/\\])/.test(retour) ? retour : '/';
  }

  private messageDErreur(erreur: unknown): string {
    if (!(erreur instanceof HttpErrorResponse)) return this.i18n.t('login.networkError');
    if (erreur.status === 0) return this.i18n.t('login.networkError');
    if (this.mode() === 'inscription' && erreur.status === 409) {
      return this.i18n.t('google.erreur.pseudoPris');
    }
    if (this.mode() === 'inscription') return this.i18n.t('login.registerError');
    if (erreur.status === 401 || erreur.status === 403) return this.i18n.t('login.badCreds');
    return this.i18n.t('login.serverError', { statut: String(erreur.status) });
  }
}
