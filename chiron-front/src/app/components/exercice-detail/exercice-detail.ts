import {
  Component,
  OnInit,
  computed,
  effect,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorPause, phosphorPlay, phosphorX } from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../service/catalogue.service';
import { ChironApi, ExerciceDefinitionDto, PassagePrecedent } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { LocalizePipe, TranslatePipe } from '../../service/translate.pipe';
import { imageDuMuscle, variantes } from '../../shared/catalogue';
import { demonstrationDe } from '../../shared/gestes';
import { clesDeLaFaconDeNoter } from '../../shared/soulevement';
import { Chaleurs, estUnMuscle } from '../../shared/statue';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { ilYA } from '../../util/dates';
import { LecteurAchille } from '../ui/achille/lecteur/lecteur';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { Statue } from '../ui/statue/statue';
import { HeaderComponent } from '../shared/header/header';
import { VignetteExercice } from '../shared/vignette-exercice/vignette-exercice';

const COTE_DE_LA_VIGNETTE = 240;
const CHALEUR_SECONDAIRE = 0.45;
const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const PHRASE = /(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u;

const lignes = (texte: string) => texte.split('\n').flatMap((ligne) => ligne.trim() || []);

@Component({
  selector: 'app-exercice-detail',
  imports: [
    Bouton,
    Etat,
    HeaderComponent,
    LecteurAchille,
    LocalizePipe,
    NgIcon,
    RouterLink,
    Statue,
    TranslatePipe,
    VignetteExercice,
  ],
  providers: [provideIcons({ phosphorPause, phosphorPlay, phosphorX })],
  templateUrl: './exercice-detail.html',
})
export class ExerciceDetailComponent implements OnInit {
  readonly id = input.required({ transform: numberAttribute });

  protected readonly exercice = signal<Chargement<ExerciceDefinitionDto>>(EN_ATTENTE);
  protected readonly dernier = signal<PassagePrecedent | null>(null);
  protected readonly enMouvement = signal(!window.matchMedia?.(ANIMATIONS_REDUITES).matches);

  protected readonly fiche = computed(() => {
    const exercice = this.exercice();
    return exercice.etat === 'pret' ? exercice.valeur : null;
  });
  protected readonly photoNette = signal<string | null>(null);
  // WHY: la vignette de la liste est déjà en mémoire. Agrandie, elle tient la place de la photo
  // pendant que celle-ci arrive, et le passage de la liste à la fiche se voit d'un seul trait.
  protected readonly apercu = computed(() =>
    this.catalogue.parId().get(this.id())?.photo
      ? this.api.getExerciceImageUrl(this.id(), 0, COTE_DE_LA_VIGNETTE)
      : null,
  );
  protected readonly statueIndisponible = signal(false);
  protected readonly geste = computed(() => {
    const fiche = this.fiche();
    return fiche && !this.statueIndisponible() ? demonstrationDe(fiche) : null;
  });
  protected readonly statuePrete = linkedSignal({ source: this.id, computation: () => false });
  protected readonly consigneEnCours = linkedSignal<number, number | null>({
    source: this.id,
    computation: () => null,
  });
  protected readonly image = computed(() => imageDuMuscle(this.fiche()?.musclePrincipal ?? null));
  protected readonly chaleurs = computed<Chaleurs>(() => {
    const fiche = this.fiche();
    if (!fiche) return {};
    const secondaires = fiche.musclesSecondaires.filter(estUnMuscle);
    return {
      ...Object.fromEntries(secondaires.map((muscle) => [muscle, CHALEUR_SECONDAIRE])),
      ...(fiche.musclePrincipal && estUnMuscle(fiche.musclePrincipal)
        ? { [fiche.musclePrincipal]: 1 }
        : {}),
    };
  });
  protected readonly miseEnPlace = computed(() =>
    lignes(this.i18n.pick(this.fiche()?.miseEnPlaceFr, this.fiche()?.miseEnPlaceEn)),
  );
  protected readonly erreurs = computed(() =>
    lignes(this.i18n.pick(this.fiche()?.erreursFr, this.fiche()?.erreursEn)),
  );
  protected readonly etapes = computed(() => {
    const texte = this.i18n.pick(this.fiche()?.descriptionFr, this.fiche()?.descriptionEn).trim();
    const separees = lignes(texte);
    return separees.length > 1 ? separees : texte.split(PHRASE).filter(Boolean);
  });
  protected readonly resume = computed(() =>
    this.i18n.lang() === 'fr' ? (this.fiche()?.resumeFr ?? '') : '',
  );
  protected readonly variantes = computed(() => {
    const catalogue = this.catalogue.exercices();
    if (catalogue.etat !== 'pret') return [];
    const exercice = catalogue.valeur.find(({ id }) => id === this.id());
    return exercice ? variantes(exercice, catalogue.valeur) : [];
  });
  protected readonly dernierPassage = computed(() => {
    const dernier = this.dernier();
    const series = dernier?.exercice.series?.filter(({ reps }) => reps) ?? [];
    if (!dernier || !series.length) return null;
    return {
      quand: ilYA(dernier.quand, new Date(), this.i18n.lang()),
      facon: clesDeLaFaconDeNoter(dernier.exercice, this.fiche()),
      series: series.map(({ poids, reps }) => ({ poids: this.nombre(poids ?? 0), reps })),
    };
  });

  constructor(
    protected readonly catalogue: CatalogueService,
    private api: ChironApi,
    private i18n: I18nService,
  ) {
    effect(() => this.lire(this.id()));
  }

  ngOnInit(): void {
    this.catalogue.charger();
  }

  protected lire(id: number): void {
    this.exercice.set(EN_ATTENTE);
    this.dernier.set(null);
    suivre(this.api.getExerciceById(id), this.exercice);
    this.api.getPassagePrecedent(id).subscribe({
      next: (passage) => this.dernier.set(passage),
      error: () => this.dernier.set(null),
    });
  }

  protected basculerMouvement(): void {
    this.enMouvement.update((enMouvement) => !enMouvement);
  }

  private nombre(valeur: number): string {
    return new Intl.NumberFormat(this.i18n.lang(), { maximumFractionDigits: 2 }).format(valeur);
  }
}
