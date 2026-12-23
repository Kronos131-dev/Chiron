import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ChironApi } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { SceneConnexion } from '../shared/scene-connexion/scene-connexion';
import { Bouton } from '../ui/bouton/bouton';
import { Champ } from '../ui/champ/champ';
import { Saisie } from '../ui/champ/saisie';

const ARDEUR_AU_REPOS = 0.3;
const LONGUEUR_MIN = 6;
const REDIRECTION_MS = 3000;
const CRITERES_DE_FORCE = [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/];

@Component({
  selector: 'app-reset-password',
  imports: [Bouton, Champ, FormsModule, RouterLink, Saisie, SceneConnexion, TranslatePipe],
  templateUrl: './reset-password.html',
})
export class ResetPassword implements OnInit, OnDestroy {
  protected readonly jeton = signal('');
  protected readonly motDePasse = signal('');
  protected readonly confirmation = signal('');
  protected readonly enCours = signal(false);
  protected readonly reussite = signal(false);
  protected readonly erreur = signal('');
  private readonly tentative = signal(false);
  private redirection?: ReturnType<typeof setTimeout>;

  protected readonly paliersDeForce = CRITERES_DE_FORCE.map((_, rang) => rang + 1);
  protected readonly force = computed(
    () => CRITERES_DE_FORCE.filter((critere) => critere.test(this.motDePasse())).length,
  );

  protected readonly erreurLongueur = computed(() =>
    this.tentative() && this.motDePasse().length < LONGUEUR_MIN
      ? this.i18n.t('reset.minChars')
      : '',
  );
  protected readonly erreurConfirmation = computed(() =>
    this.tentative() && this.confirmation() !== this.motDePasse()
      ? this.i18n.t('reset.noMatch')
      : '',
  );

  protected readonly ardeur = computed(() => {
    if (this.enCours() || this.reussite()) return 1;
    return ARDEUR_AU_REPOS + (1 - ARDEUR_AU_REPOS) * (this.force() / this.paliersDeForce.length);
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private chironApi: ChironApi,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    this.jeton.set(this.route.snapshot.queryParamMap.get('token') ?? '');
    if (!this.jeton()) this.erreur.set(this.i18n.t('reset.invalidLink'));
  }

  ngOnDestroy(): void {
    clearTimeout(this.redirection);
  }

  protected envoyer(): void {
    if (this.enCours()) return;
    this.tentative.set(true);
    if (this.motDePasse().length < LONGUEUR_MIN || this.confirmation() !== this.motDePasse()) {
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');
    this.chironApi
      .resetPassword(this.jeton(), this.motDePasse())
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => {
          this.reussite.set(true);
          this.redirection = setTimeout(() => this.router.navigate(['/login']), REDIRECTION_MS);
        },
        error: (erreur) =>
          this.erreur.set(erreur.error?.message || this.i18n.t('reset.invalidOrExpired')),
      });
  }
}
