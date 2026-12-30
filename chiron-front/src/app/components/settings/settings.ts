import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ChironApi, FitbitLinkStatus } from '../../service/chiron-api';
import { AuthService } from '../../service/auth.service';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService, Lang } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { estNatif, ouvrirDansUnOnglet } from '../../service/plateforme';
import { ChironCourse } from '../../service/chiron-course.plugin';
import { ressembleAUnEmail } from '../../util/pseudo';
import { AccordSante } from '../shared/accord-sante/accord-sante';
import { BoutonGoogle } from '../shared/bouton-google/bouton-google';
import { ChoixDeconnexion, DeconnexionSante } from '../shared/deconnexion-sante/deconnexion-sante';
import { LiensLegaux } from '../shared/liens-legaux/liens-legaux';
import { ReglagesRepos } from '../shared/reglages-repos/reglages-repos';
import { HeaderComponent } from '../shared/header/header';
import { TranslatePipe } from '../../service/translate.pipe';
import { ChoixStatue } from './choix-statue/choix-statue';
import { HorsConnexion } from './hors-connexion/hors-connexion';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    BoutonGoogle,
    ChoixStatue,
    CommonModule,
    FormsModule,
    HeaderComponent,
    HorsConnexion,
    LiensLegaux,
    RouterLink,
    TranslatePipe,
  ],
  templateUrl: './settings.html',
})
export class Settings implements OnInit, OnDestroy {
  username: string;
  currentEmail = signal<string | null>(null);
  emailGoogle = signal<string | null>(null);
  aUnMotDePasse = signal(true);
  currentPrenom = signal<string | null>(null);
  currentNom = signal<string | null>(null);

  openSection = signal<
    'password' | 'email' | 'username' | 'identity' | 'tonnage' | 'ai' | 'language' | 'delete' | null
  >(null);

  /** Langue active (signal du service i18n), exposée au template via `lang()`. */
  get lang() {
    return this.i18n.lang;
  }

  // --- Préférences de calcul du tonnage ---

  // --- Fournisseur d'IA du coach ---
  /** Gemini réellement disponible côté serveur (clé configurée) ; sinon repli Mistral. */

  // Champs password
  currentPasswordForPwd = '';
  newPassword = '';
  confirmPassword = '';

  // Champs email / username
  newEmail = '';
  newUsername = '';

  // Champs identité (prénom / nom)
  newPrenom = '';
  newNom = '';

  // Suppression
  deleteConfirm = '';

  successMessage = signal('');
  errorMessage = signal('');
  isLoading = signal(false);

  // --- Liaison Fitbit ---
  fitbitStatus = signal<FitbitLinkStatus | null>(null);
  finFitbit = computed(() => {
    const fin = this.fitbitStatus()?.expireLe;
    return fin
      ? new Intl.DateTimeFormat(this.i18n.lang(), { day: 'numeric', month: 'long' }).format(
          new Date(fin),
        )
      : null;
  });
  isFitbitConnecting = signal(false);
  fitbitError = signal<string | null>(null);
  private fitbitPollHandle: ReturnType<typeof setInterval> | null = null;

  constructor(
    private chironApi: ChironApi,
    private authService: AuthService,
    private router: Router,
    public i18n: I18nService,
    private dialogue: DialogueService,
    private notifications: NotificationService,
  ) {
    this.username = this.authService.getUsername() || '';
    this.newUsername = this.username;
    this.chironApi.getSettingsInfo().subscribe({
      next: (info) => {
        this.currentEmail.set(info.email);
        this.emailGoogle.set(info.emailGoogle);
        this.aUnMotDePasse.set(info.motDePasse);
        this.newEmail = info.email ?? '';
        this.currentPrenom.set(info.prenom);
        this.currentNom.set(info.nom);
        this.newPrenom = info.prenom ?? '';
        this.newNom = info.nom ?? '';
      },
    });
  }

  ngOnInit() {
    this.loadFitbitStatus();
  }

  protected reglerLeRepos(): void {
    this.dialogue.ouvrirFeuille(ReglagesRepos);
  }

  /** Change la langue de l'application (switch à chaud) et la persiste. */
  setLanguage(l: Lang) {
    if (this.i18n.lang() === l) return;
    this.i18n.setLang(l);
    this.successMessage.set(this.i18n.t('settings.language.updated'));
    setTimeout(() => this.successMessage.set(''), 2500);
  }

  ngOnDestroy() {
    this.stopFitbitPolling();
  }

  toggle(
    section:
      | 'password'
      | 'email'
      | 'username'
      | 'identity'
      | 'tonnage'
      | 'ai'
      | 'language'
      | 'delete',
  ) {
    this.openSection.set(this.openSection() === section ? null : section);
    this.clearFeedback();
  }

  private clearFeedback() {
    this.successMessage.set('');
    this.errorMessage.set('');
  }

  onChangePassword() {
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage.set(this.i18n.t('settings.password.mismatch'));
      return;
    }
    this.isLoading.set(true);
    this.clearFeedback();
    this.chironApi
      .changePassword({
        currentPassword: this.currentPasswordForPwd,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.successMessage.set(this.i18n.t('settings.password.updated'));
          this.aUnMotDePasse.set(true);
          this.currentPasswordForPwd = '';
          this.newPassword = '';
          this.confirmPassword = '';
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err.error?.message || this.i18n.t('settings.password.wrong'));
        },
      });
  }

  onChangeEmail() {
    this.isLoading.set(true);
    this.clearFeedback();
    this.chironApi.changeEmail({ newEmail: this.newEmail }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.currentEmail.set(this.newEmail);
        this.successMessage.set(this.i18n.t('settings.email.updated'));
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || this.i18n.t('settings.email.error'));
      },
    });
  }

  onChangeIdentity() {
    this.isLoading.set(true);
    this.clearFeedback();
    const prenom = this.newPrenom.trim() || null;
    const nom = this.newNom.trim() || null;
    this.chironApi.changeIdentity({ prenom, nom }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.currentPrenom.set(prenom);
        this.currentNom.set(nom);
        this.successMessage.set(this.i18n.t('settings.identity.updated'));
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || this.i18n.t('settings.identity.error'));
      },
    });
  }

  onChangeUsername() {
    this.clearFeedback();
    const pseudo = this.newUsername.trim();
    if (!pseudo || ressembleAUnEmail(pseudo)) {
      this.errorMessage.set(this.i18n.t(pseudo ? 'login.usernameEmail' : 'login.usernameRequired'));
      return;
    }
    this.isLoading.set(true);
    this.chironApi.changeUsername({ newUsername: pseudo }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.authService.saveToken(res.token);
        this.username = pseudo;
        this.successMessage.set(this.i18n.t('settings.username.updated'));
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || this.i18n.t('settings.username.error'));
      },
    });
  }

  onDeleteAccount() {
    if (this.deleteConfirm !== this.username) {
      this.errorMessage.set(this.i18n.t('settings.delete.mismatch'));
      return;
    }
    this.isLoading.set(true);
    this.chironApi.deleteProfile(this.username).subscribe({
      next: () => {
        this.authService.logout();
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set(this.i18n.t('settings.delete.error'));
      },
    });
  }

  // --- Profil sportif ---

  goToOnboarding() {
    this.router.navigate(['/onboarding']);
  }

  // --- Liaison Fitbit ---

  readonly natif = estNatif();

  exempterBatterie() {
    ChironCourse.exempterBatterie().catch(() => {});
  }

  loadFitbitStatus() {
    this.chironApi.getFitbitStatus().subscribe({
      next: (status) => this.fitbitStatus.set(status),
      error: () => this.fitbitStatus.set(null),
    });
  }

  async connectFitbit(): Promise<void> {
    this.fitbitError.set(null);
    const accord = await firstValueFrom(this.dialogue.ouvrirFeuille<boolean>(AccordSante).closed, {
      defaultValue: false,
    });
    if (!accord) return;
    this.isFitbitConnecting.set(true);
    this.chironApi.getFitbitAuthorizeUrl().subscribe({
      next: ({ authorizeUrl }) => {
        ouvrirDansUnOnglet(authorizeUrl);
        this.startFitbitPolling();
      },
      error: () => {
        this.isFitbitConnecting.set(false);
        this.fitbitError.set(this.i18n.t('settings.fitbit.startError'));
      },
    });
  }

  async disconnectFitbit(): Promise<void> {
    const choix = await firstValueFrom(
      this.dialogue.ouvrirFeuille<ChoixDeconnexion>(DeconnexionSante).closed,
      { defaultValue: undefined },
    );
    if (!choix) return;
    this.chironApi.unlinkFitbit(choix.effacer).subscribe({
      next: () => {
        this.loadFitbitStatus();
        this.notifications.succes(
          this.i18n.t(
            choix.effacer ? 'settings.fitbit.effacer.fait' : 'settings.fitbit.deconnecter.fait',
          ),
        );
      },
      error: () => this.notifications.erreur(this.i18n.t('settings.fitbit.disconnectError')),
    });
  }

  async delierGoogle(): Promise<void> {
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('google.delier.titre'),
      message: this.i18n.t('google.delier.message'),
      action: this.i18n.t('google.delier.action'),
      danger: true,
    });
    if (!accord) return;
    this.chironApi.delierGoogle().subscribe({
      next: () => this.emailGoogle.set(null),
      error: () => this.notifications.erreur(this.i18n.t('google.delier.erreur')),
    });
  }

  goToFitbitDashboard() {
    this.router.navigate(['/fitbit']);
  }

  private startFitbitPolling() {
    this.stopFitbitPolling();
    let elapsedSeconds = 0;
    this.fitbitPollHandle = setInterval(() => {
      elapsedSeconds += 3;
      this.chironApi.getFitbitStatus().subscribe({
        next: (status) => {
          if (status.linked) {
            this.fitbitStatus.set(status);
            this.isFitbitConnecting.set(false);
            this.stopFitbitPolling();
          }
        },
        error: () => {},
      });
      if (elapsedSeconds >= 180) {
        this.isFitbitConnecting.set(false);
        this.stopFitbitPolling();
      }
    }, 3000);
  }

  private stopFitbitPolling() {
    if (this.fitbitPollHandle != null) {
      clearInterval(this.fitbitPollHandle);
      this.fitbitPollHandle = null;
    }
  }

  // --- Import manuel d'un rapport Visbody (PDF) ---
  visbodyUploading = signal(false);
  visbodyMessage = signal<string | null>(null);
  visbodyError = signal(false);

  uploadVisbody(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.visbodyUploading.set(true);
    this.visbodyMessage.set(null);
    this.chironApi.uploadVisbodyPdf(file).subscribe({
      next: (res) => {
        this.visbodyUploading.set(false);
        this.visbodyError.set(res.outcome === 'INVALID' || res.outcome === 'USER_NOT_FOUND');
        this.visbodyMessage.set(res.detail);
        input.value = '';
      },
      error: (err) => {
        this.visbodyUploading.set(false);
        this.visbodyError.set(true);
        this.visbodyMessage.set(err?.error?.detail ?? this.i18n.t('settings.visbody.importError'));
        input.value = '';
      },
    });
  }

  // --- Import manuel d'un export Boditrax (CSV) ---
  boditraxUploading = signal(false);
  boditraxMessage = signal<string | null>(null);
  boditraxError = signal(false);

  uploadBoditrax(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.boditraxUploading.set(true);
    this.boditraxMessage.set(null);
    this.chironApi.uploadBoditraxCsv(file).subscribe({
      next: (res) => {
        this.boditraxUploading.set(false);
        this.boditraxError.set(res.outcome === 'INVALID' || res.outcome === 'USER_NOT_FOUND');
        this.boditraxMessage.set(res.detail);
        input.value = '';
      },
      error: (err) => {
        this.boditraxUploading.set(false);
        this.boditraxError.set(true);
        this.boditraxMessage.set(
          err?.error?.detail ?? this.i18n.t('settings.boditrax.importError'),
        );
        input.value = '';
      },
    });
  }
}
