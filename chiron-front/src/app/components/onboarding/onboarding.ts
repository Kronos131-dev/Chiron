import { Component, ElementRef, OnInit, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorArrowLeft, phosphorX } from '@ng-icons/phosphor-icons/regular';
import { finalize } from 'rxjs';
import {
  ChironApi,
  NiveauExperience,
  ObjectifPrincipal,
  Sexe,
  TypeEquipement,
  UserProfileSetup,
} from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { NavigationService } from '../../service/navigation.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { SceneConnexion } from '../shared/scene-connexion/scene-connexion';
import { Bouton } from '../ui/bouton/bouton';
import { Champ } from '../ui/champ/champ';
import { Saisie } from '../ui/champ/saisie';
import { Compteur } from '../ui/compteur/compteur';
import { OptionAChoisir, Options } from '../ui/options/options';
import { OptionSegment, Segments } from '../ui/segments/segments';

const ETAPES = [1, 2, 3, 4] as const;

const SEXES: OptionSegment[] = (['HOMME', 'FEMME', 'AUTRE'] satisfies Sexe[]).map((valeur) => ({
  valeur,
  cle: `onboarding.sexe.${valeur}`,
}));

const NIVEAUX: OptionAChoisir[] = (
  ['DEBUTANT', 'INTERMEDIAIRE', 'AVANCE', 'EXPERT'] satisfies NiveauExperience[]
).map((valeur) => ({
  valeur,
  cle: `onboarding.niveau.${valeur}`,
  aide: `onboarding.niveau.${valeur}.hint`,
}));

const OBJECTIFS: OptionAChoisir[] = (
  [
    'FORCE',
    'HYPERTROPHIE',
    'ENDURANCE',
    'PERTE_DE_GRAS',
    'MAINTIEN',
    'SANTE_GENERALE',
  ] satisfies ObjectifPrincipal[]
).map((valeur) => ({ valeur, cle: `onboarding.objectif.${valeur}` }));

const MATERIELS: OptionAChoisir[] = (
  [
    'POIDS_DU_CORPS',
    'HALTERES',
    'BARRE',
    'MACHINE',
    'POULIE',
    'KETTLEBELL',
    'ELASTIQUE',
    'BARRE_FIXE',
    'ANNEAUX',
    'AUTRE',
  ] satisfies TypeEquipement[]
).map((valeur) => ({ valeur, cle: `equip.${valeur}` }));

const FREQUENCES: OptionSegment[] = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  valeur: String(n),
  cle: String(n),
}));

@Component({
  selector: 'app-onboarding',
  imports: [
    Bouton,
    Champ,
    Compteur,
    FormsModule,
    NgIcon,
    Options,
    Saisie,
    SceneConnexion,
    Segments,
    TranslatePipe,
  ],
  providers: [provideIcons({ phosphorArrowLeft, phosphorX })],
  templateUrl: './onboarding.html',
})
export class OnboardingComponent implements OnInit {
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titreEtape');

  protected readonly etapes = ETAPES;
  protected readonly sexes = SEXES;
  protected readonly niveaux = NIVEAUX;
  protected readonly objectifs = OBJECTIFS;
  protected readonly materiels = MATERIELS;
  protected readonly frequences = FREQUENCES;

  protected readonly etape = signal(1);
  protected readonly dejaRempli = signal(false);
  protected readonly enCours = signal(false);
  private readonly erreur = signal('');
  private readonly tentative = signal(false);

  protected readonly dateNaissance = signal('');
  protected readonly sexe = signal<Sexe | null>(null);
  protected readonly tailleCm = signal<number | null>(null);
  protected readonly poidsCorps = signal<number | null>(null);
  protected readonly niveau = signal<NiveauExperience[]>([]);
  protected readonly objectif = signal<ObjectifPrincipal[]>([]);
  protected readonly frequence = signal<string | null>('3');
  protected readonly materiel = signal<TypeEquipement[]>(['POIDS_DU_CORPS']);
  protected readonly blessures = signal('');
  protected readonly preferences = signal('');

  protected readonly derniere = computed(() => this.etape() === ETAPES.length);
  private readonly manques = computed(() => {
    const requis: Record<number, [string, boolean][]> = {
      1: [
        ['dateNaissance', !!this.dateNaissance()],
        ['sexe', !!this.sexe()],
        ['taille', (this.tailleCm() ?? 0) > 0],
      ],
      2: [
        ['niveau', this.niveau().length > 0],
        ['objectif', this.objectif().length > 0],
      ],
      3: [['materiel', this.materiel().length > 0]],
    };
    return (requis[this.etape()] ?? []).filter(([, rempli]) => !rempli).map(([champ]) => champ);
  });

  protected readonly message = computed(() => {
    if (this.erreur()) return this.erreur();
    if (!this.tentative() || !this.manques().length) return '';
    const champs = this.manques().map((champ) => this.i18n.t(`onboarding.manque.${champ}`));
    const liste = new Intl.ListFormat(this.i18n.lang(), { type: 'conjunction' }).format(champs);
    return this.i18n.t('onboarding.manque', { liste });
  });

  constructor(
    private router: Router,
    private chironApi: ChironApi,
    private i18n: I18nService,
    private navigation: NavigationService,
  ) {}

  ngOnInit(): void {
    this.chironApi.getProfileSetup().subscribe({
      next: (profil) => this.reprendre(profil),
      error: () => this.router.navigate(['/login']),
    });
  }

  protected suivant(): void {
    if (this.enCours()) return;
    this.tentative.set(this.manques().length > 0);
    if (this.manques().length) return;
    if (this.derniere()) this.enregistrer();
    else this.aller(this.etape() + 1);
  }

  protected precedent(): void {
    if (this.etape() > 1) this.aller(this.etape() - 1);
  }

  protected quitter(): void {
    this.navigation.revenir();
  }

  private aller(etape: number): void {
    this.tentative.set(false);
    this.etape.set(etape);
    window.scrollTo({ top: 0 });
    setTimeout(() => this.titre()?.nativeElement.focus({ preventScroll: true }));
  }

  private reprendre(profil: UserProfileSetup): void {
    this.dejaRempli.set(profil.isOnboarded);
    if (profil.dateNaissance) this.dateNaissance.set(profil.dateNaissance);
    if (profil.sexe) this.sexe.set(profil.sexe);
    if (profil.tailleCm !== null) this.tailleCm.set(profil.tailleCm);
    if (profil.poidsCorps !== null) this.poidsCorps.set(profil.poidsCorps);
    if (profil.niveauExperience) this.niveau.set([profil.niveauExperience]);
    if (profil.objectifPrincipal) this.objectif.set([profil.objectifPrincipal]);
    if (profil.frequenceVisee !== null) this.frequence.set(String(profil.frequenceVisee));
    if (profil.materielDisponible?.length) this.materiel.set(profil.materielDisponible);
    if (profil.blessures) this.blessures.set(profil.blessures);
    if (profil.preferences) this.preferences.set(profil.preferences);
  }

  private enregistrer(): void {
    this.enCours.set(true);
    this.erreur.set('');
    const profil: UserProfileSetup = {
      isOnboarded: true,
      dateNaissance: this.dateNaissance() || null,
      sexe: this.sexe(),
      tailleCm: this.tailleCm(),
      poidsCorps: this.poidsCorps(),
      niveauExperience: this.niveau()[0] ?? null,
      objectifPrincipal: this.objectif()[0] ?? null,
      frequenceVisee: Number(this.frequence()),
      materielDisponible: this.materiel(),
      blessures: this.blessures().trim() || null,
      preferences: this.preferences().trim() || null,
    };
    this.chironApi
      .saveProfileSetup(profil)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => this.router.navigate(['/']),
        error: () => this.erreur.set(this.i18n.t('onboarding.saveError')),
      });
  }
}
