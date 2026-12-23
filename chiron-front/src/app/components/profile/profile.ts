import { Component, OnInit, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ChironApi } from '../../service/chiron-api';
import { AuthService } from '../../service/auth.service';
import { HeaderComponent } from '../shared/header/header';
import { TranslatePipe } from '../../service/translate.pipe';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { tierBadgeUrl } from '../../shared/tier-badges';

/**
 * Component representing the user profile view.
 * Handles the display of a user's statistics, history, programs, and settings.
 * Also manages avatar uploads and coaching relationship modifications.
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TranslatePipe],
  templateUrl: './profile.html',
  styleUrls: ['./profile.css'],
})
export class Profile implements OnInit {
  /** Reference to the hidden file input element used for avatar uploads. */
  @ViewChild('fileInput') fileInput!: ElementRef;

  /** The ID (username) of the profile currently being viewed, if provided via route params. */
  userId: string | null = null;

  /** Indicates whether the currently viewed profile belongs to the authenticated user. */
  isMyProfile = signal(true);

  /** The current search string entered in the user search bar. */
  searchQuery = signal('');

  /** The list of profiles matching the current search query. */
  searchResults = signal<any[]>([]);

  /** Data object containing the profile statistics, history, and status. */
  athleteProfile = signal<any>(null);

  /** Loading state indicator. */
  isLoading = signal(true);

  /** The username of the currently authenticated user. */
  myUsername = signal<string | null>(null);

  /** Indicates whether the currently authenticated user has administrator privileges. */
  isAdmin = signal(false);

  /**
   * Initializes a new instance of the Profile component.
   *
   * @param route       ActivatedRoute to extract route parameters.
   * @param router      Router for application navigation.
   * @param chironApi   Service for API interactions.
   * @param authService Service for authentication state management.
   */
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public chironApi: ChironApi,
    private authService: AuthService,
    private i18n: I18nService,
    private dialogue: DialogueService,
    private notifications: NotificationService,
  ) {}

  /**
   * Lifecycle hook triggered on initialization.
   * Checks the user's role and determines which profile to load based on the route parameters.
   */
  ngOnInit() {
    const currentUsername = this.authService.getUsername();
    this.myUsername.set(currentUsername);

    if (currentUsername) {
      this.chironApi.getProfile(currentUsername, currentUsername).subscribe({
        next: (profile) => {
          if (profile && profile.isAdmin) {
            this.isAdmin.set(true);
          }
        },
        error: () =>
          console.log(
            'Erreur lors de la récupération de mon propre profil pour vérifier les droits admin',
          ),
      });
    }

    this.route.paramMap.subscribe((params) => {
      this.userId = params.get('id');

      if (this.userId && this.userId !== currentUsername) {
        this.isMyProfile.set(false);
        this.loadProfile(this.userId, currentUsername);
      } else {
        this.isMyProfile.set(true);
        if (currentUsername) {
          this.loadProfile(currentUsername, currentUsername);
        }
      }
    });
  }

  /**
   * Fetches the profile data for a specific user from the API.
   *
   * @param username        The username of the profile to retrieve.
   * @param requestUsername The username of the user initiating the request.
   */
  loadProfile(username: string, requestUsername: string | null = null) {
    this.isLoading.set(true);
    if (!requestUsername) {
      requestUsername = this.myUsername() || '';
    }

    this.chironApi.getProfile(username, requestUsername).subscribe({
      next: (data) => {
        this.athleteProfile.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement profil', err);
        this.isLoading.set(false);
        this.notifications.erreur(this.i18n.t('profile.notFound'));
        this.router.navigate(['/agora']);
      },
    });
  }

  /**
   * Triggers a search for other user profiles based on the current search query.
   */
  searchProfiles() {
    const query = this.searchQuery().trim();
    if (!query) {
      this.searchResults.set([]);
      return;
    }

    const currentUsername = this.myUsername();
    if (!currentUsername) return;

    this.chironApi.searchProfiles(query, currentUsername).subscribe({
      next: (results) => this.searchResults.set(results),
      error: (err) => console.error('Erreur de recherche', err),
    });
  }

  /**
   * Navigates to a specific user's profile view.
   * Reloads the page if navigating to the same profile to ensure data freshness.
   *
   * @param username The username of the profile to navigate to.
   */
  goToProfile(username: string) {
    this.searchQuery.set('');
    this.searchResults.set([]);

    const currentUsername = this.myUsername();
    if (username === currentUsername) {
      this.router.navigate(['/profile']).then(() => window.location.reload());
    } else {
      this.router.navigate(['/profile', username]);
    }
  }

  /**
   * Programmatically opens the hidden file input dialog for avatar selection.
   */
  triggerFileInput() {
    if (this.fileInput && this.fileInput.nativeElement) {
      this.fileInput.nativeElement.click();
    }
  }

  /**
   * Handles the selection of a new avatar image and uploads it to the backend.
   *
   * @param event The file selection event.
   */
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      const currentUsername = this.myUsername();
      if (!currentUsername) return;

      this.isLoading.set(true);
      const formData = new FormData();
      formData.append('file', file);

      this.chironApi.updateProfileIcon(currentUsername, formData).subscribe({
        next: () => {
          window.location.reload();
        },
        error: (err) => {
          console.error('Erreur upload image', err);
          this.notifications.erreur(this.i18n.t('profile.imageError'));
          this.isLoading.set(false);
        },
      });
    }
  }

  /**
   * Toggles the public visibility setting of the authenticated user's profile.
   */
  toggleVisibility() {
    const currentUsername = this.myUsername();
    if (!currentUsername) return;

    const newVisibility = !this.athleteProfile().isPublic;
    this.athleteProfile.update((profile) => ({ ...profile, isPublic: newVisibility }));

    this.chironApi.updateProfileVisibility(currentUsername, newVisibility).subscribe({
      error: (err) => {
        console.error('Erreur mise à jour visibilité', err);
        this.athleteProfile.update((profile) => ({ ...profile, isPublic: !newVisibility }));
      },
    });
  }

  /**
   * Navigates to the detailed view of a specific workout program.
   * Configures query parameters to indicate read-only status or editing privileges for coaches.
   *
   * @param progId The ID of the program to view.
   */
  viewProgramme(progId: number) {
    // Coach editing an athlete's programme → open the builder in coach mode.
    if (!this.isMyProfile() && this.athleteProfile().amICoach) {
      this.router.navigate(['/programme', progId, 'edit'], {
        queryParams: { asUser: this.athleteProfile()?.username },
      });
      return;
    }

    // Otherwise: open the session view (read-only journal-style).
    const queryParams: any = { from: 'journal' };
    if (!this.isMyProfile() && !this.athleteProfile().amICoach) {
      queryParams.external = 'true';
    }
    this.router.navigate(['/session', progId], { queryParams });
  }

  /**
   * Coach action: create a new programme for the viewed athlete.
   * Visible only when the logged-in user is one of the athlete's coaches.
   */
  createProgrammeForAthlete() {
    this.router.navigate(['/programme', 'new'], {
      queryParams: { asUser: this.athleteProfile()?.username },
    });
  }

  /**
   * Copies a program from the viewed profile into the authenticated user's own profile.
   *
   * @param progId The ID of the program to copy.
   * @param event  The optional DOM click event to prevent propagation.
   */
  copyProgramme(progId: number, event?: Event) {
    if (event) {
      event.stopPropagation();
    }

    const currentUsername = this.myUsername();
    if (!currentUsername) return;

    this.isLoading.set(true);
    this.chironApi.copyProgrammeToMyProfile(progId, currentUsername).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('profile.copySuccess'));
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur copie', err);
        this.notifications.erreur(this.i18n.t('profile.copyError'));
        this.isLoading.set(false);
      },
    });
  }

  /**
   * Grants or revokes coaching privileges for the currently viewed user over the authenticated user.
   */
  toggleCoachRights() {
    const currentUsername = this.myUsername();
    const targetUsername = this.athleteProfile()?.username;

    if (!currentUsername || !targetUsername || this.isMyProfile()) return;

    const currentlyCoach = this.athleteProfile().isMyCoach;

    if (currentlyCoach) {
      this.chironApi.removeCoach(currentUsername, targetUsername).subscribe({
        next: () => {
          this.athleteProfile.update((p) => {
            return { ...p, isMyCoach: false };
          });
          this.notifications.succes(this.i18n.t('profile.coachRevoked', { user: targetUsername }));
        },
        error: (err) => {
          console.error('Erreur remove coach', err);
          this.notifications.erreur(this.i18n.t('profile.coachRevokeError'));
        },
      });
    } else {
      this.chironApi.addCoach(currentUsername, targetUsername).subscribe({
        next: () => {
          this.athleteProfile.update((p) => {
            return { ...p, isMyCoach: true };
          });
          this.notifications.succes(this.i18n.t('profile.coachGranted', { user: targetUsername }));
        },
        error: (err) => {
          console.error('Erreur add coach', err);
          this.notifications.erreur(this.i18n.t('profile.coachGrantError'));
        },
      });
    }
  }

  /**
   * Deletes the currently viewed profile.
   */
  async deleteProfile(): Promise<void> {
    const targetUsername = this.athleteProfile()?.username;
    if (!targetUsername) return;

    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('profile.supprimer.titre', { user: targetUsername }),
      message: this.i18n.t('profile.supprimer.message'),
      action: this.i18n.t('profile.supprimer.action'),
      danger: true,
    });
    if (!accord) return;

    this.isLoading.set(true);
    this.chironApi.deleteProfile(targetUsername).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('profile.deleteSuccess'));
        if (this.isMyProfile()) {
          this.authService.logout();
        } else {
          this.router.navigate(['/agora']);
        }
      },
      error: () => {
        this.notifications.erreur(this.i18n.t('profile.deleteError'));
        this.isLoading.set(false);
      },
    });
  }

  // ── Tier helpers ───────────────────────────────────────────────────────────

  getTierLevel(): number {
    return this.athleteProfile()?.performanceTierLevel ?? 1;
  }

  getTierCategory(): 'novice' | 'athlete' | 'legend' {
    const lvl = this.getTierLevel();
    if (lvl <= 2) return 'novice';
    if (lvl <= 5) return 'athlete';
    return 'legend';
  }

  getTierCategoryLabel(): string {
    const cat = this.getTierCategory();
    if (cat === 'novice') return 'Novice';
    if (cat === 'athlete') return 'Athlète';
    return 'Légende';
  }

  getCurrentTierName(): string {
    return this.athleteProfile()?.performanceTier ?? this.athleteProfile()?.rank ?? 'Éphèbe';
  }

  /** Image du badge correspondant au palier moyen (top 3 exercices). */
  getTierBadgeUrl(): string {
    return tierBadgeUrl(this.getTierLevel());
  }

  // ── Tokens couleur (--tier-*) par niveau ────────────────────────────────────

  /** Classe `tier-{lvl}` (styles.css) exposant --tier-color / --tier-metal / etc. */
  getTierVarClass(): string {
    return `tier-${this.getTierLevel()}`;
  }

  // ── Main background ─────────────────────────────────────────────────────────

  getTierBgClass(): string {
    return `tier-${this.getTierCategory()}-bg`;
  }
  getAmbientGlowClass(): string {
    return `ambient-${this.getTierCategory()}`;
  }

  // ── Décor antique (couronne, cadre, colonnes, médaille) ──────────────────────

  /** Couronne de laurier évolutive, distincte à chaque palier. */
  getCrownClass(): string {
    return `crown-lvl-${this.getTierLevel()}`;
  }
  getMedalClass(): string {
    return `medal-${this.getTierCategory()}`;
  }

  // ── Univers immersif (fond de scène, fronton, accents par niveau) ────────────

  /** Fond de scène plein écran (image + fallback CSS) par univers. */
  getSceneClass(): string {
    return `scene-${this.getTierCategory()}`;
  }
  /** Cadre ornementé (border-image) par univers ; fallback gradient-border. */
  getFrameImgClass(): string {
    return `frame-img-${this.getTierCategory()}`;
  }
  /** Calque d'accent narratif distinct par palier (nef, boucliers, étoiles…). */
  getAccentClass(): string {
    return `accent-lvl-${this.getTierLevel()}`;
  }

  // ── Profile card ────────────────────────────────────────────────────────────

  getProfileCardClass(): string {
    return `profile-card-${this.getTierCategory()}`;
  }
  getCardInnerGlowClass(): string {
    return `card-inner-${this.getTierCategory()}`;
  }
  getActionBtnClass(): string {
    return `action-btn-${this.getTierCategory()}`;
  }

  // ── Avatar ──────────────────────────────────────────────────────────────────

  getAvatarAmbientClass(): string {
    return `avatar-ambient-${this.getTierCategory()}`;
  }

  getAvatarWrapperClass(): string {
    return `avatar-wrapper-lvl-${this.getTierLevel()}`;
  }

  getAvatarImgClass(): string {
    return `avatar-img-lvl-${this.getTierLevel()}`;
  }

  getTierBadgeClass(): string {
    return `tier-badge-lvl-${this.getTierLevel()}`;
  }

  // ── Username & symbols ──────────────────────────────────────────────────────

  getUsernameClass(): string {
    return `username-${this.getTierCategory()}`;
  }

  /** Réduit la taille du pseudo affiché selon sa longueur, pour qu'il tienne dans le cadre. */
  getUsernameSizeClass(): string {
    const len = this.athleteProfile()?.username?.length ?? 0;
    if (len <= 10) return 'text-4xl';
    if (len <= 16) return 'text-3xl';
    if (len <= 24) return 'text-2xl';
    return 'text-xl';
  }

  // ── Stats ───────────────────────────────────────────────────────────────────

  getStatsCardClass(): string {
    return `stats-${this.getTierCategory()}`;
  }
  getStatsHoverClass(): string {
    return `stats-hover-${this.getTierCategory()}`;
  }
  getStatsValueClass(): string {
    return `stats-val-${this.getTierCategory()}`;
  }
  getStatsAltValueClass(): string {
    return `stats-alt-${this.getTierCategory()}`;
  }

  // ── Trésor link ─────────────────────────────────────────────────────────────

  getTresorLinkClass(): string {
    return `tresor-link-${this.getTierCategory()}`;
  }
  getTresorIconClass(): string {
    return `tresor-icon-${this.getTierCategory()}`;
  }
  getTresorTextClass(): string {
    return `tresor-text-${this.getTierCategory()}`;
  }

  // ── Sections & programmes ───────────────────────────────────────────────────

  getSectionTitleClass(): string {
    return `section-title-${this.getTierCategory()}`;
  }
  getSectionIconClass(): string {
    return `section-icon-${this.getTierCategory()}`;
  }
  getProgrammeCardClass(): string {
    return `prog-card-${this.getTierCategory()}`;
  }
  getCopyBtnClass(): string {
    return `copy-btn-${this.getTierCategory()}`;
  }
  getToggleActiveClass(): string {
    return `toggle-active-${this.getTierCategory()}`;
  }

  // ── Navigation ──────────────────────────────────────────────────────────────

  /**
   * Navigates to the Trésor page for the currently viewed profile.
   */
  goToTresor() {
    const target = this.athleteProfile()?.username;
    if (!target) return;
    if (this.isMyProfile()) {
      this.router.navigate(['/tresor']);
    } else {
      this.router.navigate(['/tresor', target]);
    }
  }

  /**
   * Navigates back to the main chat interface.
   */
  goBack() {
    this.router.navigate(['/chat']);
  }
}
