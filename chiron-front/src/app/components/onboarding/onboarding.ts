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
  Pratique,
  Sexe,
  TypeEquipement,
  UserProfileSetup,
} from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { NavigationService } from '../../service/navigation.service';
import { StatueService } from '../../service/statue.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { SceneConnexion } from '../shared/scene-connexion/scene-connexion';
import { Bouton } from '../ui/bouton/bouton';
import { Champ } from '../ui/champ/champ';
import { Saisie } from '../ui/champ/saisie';
import { Compteur } from '../ui/compteur/compteur';
import { OptionAChoisir, Options } from '../ui/options/options';
import { OptionSegment, Segments } from '../ui/segments/segments';

const ETAPES = [1, 2, 3, 4] as const;
const ETAPE_DES_MESURES = 1;

const SEXES: OptionSegment[] = (['HOMME', 'FEMME', 'AUTRE'] satisfies Sexe[]).map((valeur) => ({
  valeur,
  cle: `onboarding.sexe.${valeur}`,
}));

const PRATIQUES: OptionAChoisir[] = (['MUSCULATION', 'COURSE'] satisfies Pratique[]).map(
  (valeur) => ({
    valeur,
    cle: `onboarding.pratique.${valeur}`,
    aide: `onboarding.pratique.${valeur}.hint`,
  }),
);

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
  protected readonly pratiques = PRATIQUES;
  protected readonly niveaux = NIVEAUX;
  protected readonly objectifs = OBJECTIFS;
  protected readonly materiels = MATERIELS;
  protected readonly frequences = FREQUENCES;

  protected readonly pret = signal(false);
  protected readonly etape = signal(1);
  protected readonly dejaRempli = signal(false);
  protected readonly enCours = signal(false);
  private readonly erreur = signal('');
  private readonly tentative = signal(false);

  protected readonly dateNaissance = signal('');
  protected readonly sexe = signal<Sexe | null>(null);
  protected readonly tailleCm = signal<number | null>(null);
  protected readonly poidsCorps = signal<number | null>(null);
  protected readonly pratique = signal<Pratique[]>([]);
  protected readonly niveau = signal<NiveauExperience[]>([]);
  protected readonly objectif = signal<ObjectifPrincipal[]>([]);
  protected readonly frequence = signal<string | null>(null);
  protected readonly materiel = signal<TypeEquipement[]>([]);
  protected readonly blessures = signal('');
  protected readonly preferences = signal('');

  protected readonly derniere = computed(() => this.etape() === ETAPES.length);
  protected readonly peutPasser = computed(
    () => !this.dejaRempli() && this.etape() > ETAPE_DES_MESURES,
  );
  private readonly mesuresManquantes = computed(() =>
    Object.entries({
      dateNaissance: this.dateNaissance(),
      sexe: this.sexe(),
      taille: this.tailleCm(),
      poids: this.poidsCorps(),
    })
      .filter(([, valeur]) => !valeur)
      .map(([champ]) => champ),
  );

  protected readonly message = computed(() => {
    if (this.erreur()) return this.erreur();
    if (!this.tentative() || !this.mesuresManquantes().length) return '';
    const champs = this.mesuresManquantes().map((c) => this.i18n.t(`onboarding.manque.${c}`));
    const liste = new Intl.ListFormat(this.i18n.lang(), { type: 'conjunction' }).format(champs);
    return this.i18n.t('onboarding.manque', { liste });
  });

  constructor(
    private router: Router,
    private chironApi: ChironApi,
    private i18n: I18nService,
    private navigation: NavigationService,
    private statue: StatueService,
  ) {}

  ngOnInit(): void {
    this.chironApi.getProfileSetup().subscribe({
      next: (profil) => this.reprendre(profil),
      error: () => this.router.navigate(['/login']),
    });
  }

  protected suivant(): void {
    if (this.enCours()) return;
    const bloque = this.etape() === ETAPE_DES_MESURES && this.mesuresManquantes().length > 0;
    this.tentative.set(bloque);
    if (bloque) return;
    if (this.derniere()) this.enregistrer();
    else this.aller(this.etape() + 1);
  }

  protected precedent(): void {
    if (this.etape() > 1) this.aller(this.etape() - 1);
  }

  protected quitter(): void {
    this.navigation.revenir();
  }

  protected enregistrer(): void {
    if (this.enCours()) return;
    this.enCours.set(true);
    this.erreur.set('');
    const profil: UserProfileSetup = {
      isOnboarded: true,
      dateNaissance: this.dateNaissance() || null,
      sexe: this.sexe(),
      tailleCm: this.tailleCm(),
      poidsCorps: this.poidsCorps(),
      pratique: this.pratique()[0] ?? null,
      niveauExperience: this.niveau()[0] ?? null,
      objectifPrincipal: this.objectif()[0] ?? null,
      frequenceVisee: this.frequence() ? Number(this.frequence()) : null,
      materielDisponible: this.materiel(),
      blessures: this.blessures().trim() || null,
      preferences: this.preferences().trim() || null,
    };
    this.chironApi
      .saveProfileSetup(profil)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => {
          this.statue.charger();
          void this.router.navigate(['/']);
        },
        error: () => this.erreur.set(this.i18n.t('onboarding.saveError')),
      });
  }

  private aller(etape: number): void {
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
    if (profil.pratique) this.pratique.set([profil.pratique]);
    if (profil.niveauExperience) this.niveau.set([profil.niveauExperience]);
    if (profil.objectifPrincipal) this.objectif.set([profil.objectifPrincipal]);
    if (profil.frequenceVisee !== null) this.frequence.set(String(profil.frequenceVisee));
    if (profil.materielDisponible?.length) this.materiel.set(profil.materielDisponible);
    if (profil.blessures) this.blessures.set(profil.blessures);
    if (profil.preferences) this.preferences.set(profil.preferences);
    this.pret.set(true);
  }
}
