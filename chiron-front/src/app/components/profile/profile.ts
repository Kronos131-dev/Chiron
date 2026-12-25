import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCamera,
  phosphorCaretRight,
  phosphorCopy,
  phosphorMagnifyingGlass,
  phosphorPencilSimple,
  phosphorPlus,
  phosphorShieldStar,
  phosphorTrash,
  phosphorHandshake,
} from '@ng-icons/phosphor-icons/regular';
import { AuthService } from '../../service/auth.service';
import {
  ChironApi,
  PerformanceExercise,
  PerformanceSummary,
  Profil,
} from '../../service/chiron-api';
import { CompteService } from '../../service/compte.service';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { RangVuService } from '../../service/rang-vu.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { NIVEAU_MAX, niveauValide, rangSuivant } from '../../shared/mondes';
import { tierBadgeUrl } from '../../shared/tier-badges';
import { TIERS } from '../../shared/tiers';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { ChiffreVivant } from '../ui/chiffre-vivant/chiffre-vivant';
import { Etat } from '../ui/etat/etat';
import { Decor } from '../ui/monde/decor/decor';
import { Portail } from '../ui/monde/portail/portail';
import { DernierArret } from './dernier-arret/dernier-arret';

const ICONE_PAR_DEFAUT = 'default_icon.png';

@Component({
  selector: 'app-profile',
  imports: [
    Bouton,
    ChiffreVivant,
    Decor,
    DernierArret,
    Etat,
    HeaderComponent,
    NgIcon,
    Portail,
    RouterLink,
    TranslatePipe,
  ],
  providers: [
    provideIcons({
      phosphorCamera,
      phosphorCaretRight,
      phosphorCopy,
      phosphorMagnifyingGlass,
      phosphorPencilSimple,
      phosphorPlus,
      phosphorShieldStar,
      phosphorTrash,
      phosphorHandshake,
    }),
  ],
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  protected readonly profil = signal<Profil | null>(null);
  protected readonly echec = signal(false);
  protected readonly occupe = signal(false);
  protected readonly estLeMien = signal(true);
  protected readonly apercu = signal<number | null>(null);
  private readonly performances = signal<PerformanceExercise[]>([]);
  private readonly champPhoto = viewChild<ElementRef<HTMLInputElement>>('champPhoto');

  protected readonly montee = signal(false);

  protected readonly rangs = TIERS;
  protected readonly total = NIVEAU_MAX;
  protected readonly niveau = computed(() => niveauValide(this.profil()?.performanceTierLevel));
  protected readonly niveauMontre = computed(() => this.apercu() ?? this.niveau());
  protected readonly rangMontre = computed(() => TIERS[this.niveauMontre() - 1].name);
  protected readonly medaille = computed(() => tierBadgeUrl(this.niveauMontre()));
  protected readonly prochain = computed(() => rangSuivant(this.niveau(), this.performances()));
  protected readonly photo = computed(() => {
    const icone = this.profil()?.icon;
    return icone && icone !== ICONE_PAR_DEFAUT ? this.chironApi.getImageUrl(icone) : null;
  });
  protected readonly tailleDuNom = computed(() => {
    const longueur = this.profil()?.username.length ?? 0;
    if (longueur <= 9) return 'text-[clamp(1.625rem,8vw,2.5rem)]';
    if (longueur <= 15) return 'text-[clamp(1.25rem,6vw,2rem)]';
    return 'text-[clamp(1rem,4.6vw,1.375rem)]';
  });

  private nomDemande = '';

  constructor(
    protected readonly compte: CompteService,
    private route: ActivatedRoute,
    private router: Router,
    private chironApi: ChironApi,
    private authService: AuthService,
    private i18n: I18nService,
    private dialogue: DialogueService,
    private notifications: NotificationService,
    private rangVu: RangVuService,
    private destruction: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destruction)).subscribe((parametres) => {
      const moi = this.moi();
      this.nomDemande = parametres.get('id') || moi;
      this.estLeMien.set(this.nomDemande === moi);
      this.profil.set(null);
      this.apercu.set(null);
      this.montee.set(false);
      this.performances.set([]);
      this.charger();
    });
  }

  protected charger(): void {
    const nom = this.nomDemande;
    if (!nom) return;
    this.echec.set(false);
    this.chironApi.getProfile(nom, this.moi()).subscribe({
      next: (profil: Profil) => {
        if (nom !== this.nomDemande) return;
        this.profil.set(profil);
        if (this.estLeMien() && this.rangVu.vientDeMonter(nom, this.niveau())) {
          this.montee.set(true);
        }
      },
      error: () => this.signalerLEchec(),
    });
    if (this.estLeMien()) this.chargerLesPerformances(nom);
  }

  protected montrer(niveau: number): void {
    this.montee.set(false);
    this.apercu.set(niveau === this.niveau() ? null : niveau);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected choisirUnePhoto(): void {
    this.champPhoto()?.nativeElement.click();
  }

  protected envoyerLaPhoto(champ: HTMLInputElement): void {
    const photo = champ.files?.[0];
    champ.value = '';
    if (!photo) return;
    const formulaire = new FormData();
    formulaire.append('file', photo);
    this.occupe.set(true);
    this.chironApi.updateProfileIcon(this.moi(), formulaire).subscribe({
      next: () => {
        this.occupe.set(false);
        this.charger();
        this.compte.rafraichir();
      },
      error: () => this.refuser('profile.imageError'),
    });
  }

  protected basculerLaVisibilite(visible: boolean): void {
    this.modifier({ isPublic: visible });
    this.chironApi.updateProfileVisibility(this.moi(), visible).subscribe({
      error: () => {
        this.modifier({ isPublic: !visible });
        this.notifications.erreur(this.i18n.t('profile.visibleErreur'));
      },
    });
  }

  protected ouvrirLeProgramme(id: number): void {
    const profil = this.profil();
    if (!profil) return;
    if (!this.estLeMien() && profil.amICoach) {
      this.router.navigate(['/programme', id, 'edit'], {
        queryParams: { asUser: profil.username },
      });
      return;
    }
    this.router.navigate(['/session', id], {
      queryParams: this.estLeMien() ? { from: 'journal' } : { from: 'journal', external: 'true' },
    });
  }

  protected creerPourLAthlete(): void {
    this.router.navigate(['/programme', 'new'], {
      queryParams: { asUser: this.profil()?.username },
    });
  }

  protected copier(id: number): void {
    this.occupe.set(true);
    this.chironApi.copyProgrammeToMyProfile(id, this.moi()).subscribe({
      next: () => {
        this.occupe.set(false);
        this.notifications.succes(this.i18n.t('profile.copySuccess'));
      },
      error: () => this.refuser('profile.copyError'),
    });
  }

  protected basculerLeCoach(): void {
    const profil = this.profil();
    if (!profil || this.estLeMien()) return;
    const retirer = profil.isMyCoach;
    const demande = retirer
      ? this.chironApi.removeCoach(this.moi(), profil.username)
      : this.chironApi.addCoach(this.moi(), profil.username);
    this.occupe.set(true);
    demande.subscribe({
      next: () => {
        this.occupe.set(false);
        this.modifier({ isMyCoach: !retirer });
        const cle = retirer ? 'profile.coachRevoked' : 'profile.coachGranted';
        this.notifications.succes(this.i18n.t(cle, { user: profil.username }));
      },
      error: () => this.refuser(retirer ? 'profile.coachRevokeError' : 'profile.coachGrantError'),
    });
  }

  protected async supprimerLeCompte(): Promise<void> {
    const nom = this.profil()?.username;
    if (!nom || this.estLeMien()) return;
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('profile.supprimer.titre', { user: nom }),
      message: this.i18n.t('profile.supprimer.message'),
      action: this.i18n.t('profile.supprimer.action'),
      danger: true,
    });
    if (!accord) return;
    this.occupe.set(true);
    this.chironApi.deleteProfile(nom).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('profile.deleteSuccess'));
        this.router.navigate(['/agora']);
      },
      error: () => this.refuser('profile.deleteError'),
    });
  }

  protected manque(nombre: number): string {
    return this.i18n.pluriel('profile.manque', nombre);
  }

  protected jour(date: string): string {
    return new Date(date).toLocaleDateString(this.i18n.lang(), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  private moi(): string {
    return this.authService.getUsername() ?? '';
  }

  private modifier(changement: Partial<Profil>): void {
    this.profil.update((profil) => profil && { ...profil, ...changement });
  }

  private refuser(cle: string): void {
    this.occupe.set(false);
    this.notifications.erreur(this.i18n.t(cle));
  }

  private signalerLEchec(): void {
    if (this.estLeMien()) {
      if (!this.profil()) this.echec.set(true);
      return;
    }
    this.notifications.erreur(this.i18n.t('profile.notFound'));
    this.router.navigate(['/agora']);
  }

  private chargerLesPerformances(nom: string): void {
    this.chironApi.getPerformanceSummary(nom).subscribe({
      next: ({ exercises }: PerformanceSummary) => {
        if (nom === this.nomDemande) this.performances.set(exercises);
      },
      error: () => this.performances.set([]),
    });
  }
}
