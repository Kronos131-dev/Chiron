import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorArrowLeft, phosphorCaretRight } from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../../service/catalogue.service';
import { ExerciceCatalogue } from '../../../../service/chiron-api';
import { I18nService } from '../../../../service/i18n.service';
import { OrdreMuscles } from '../../../../service/ordre-muscles.service';
import { PratiquesService } from '../../../../service/pratiques.service';
import { TranslatePipe } from '../../../../service/translate.pipe';
import { imageDuMuscle } from '../../../../shared/catalogue';
import {
  Mouvement,
  Place,
  aPartDe,
  dejaFaits,
  enLigne,
  estLAccueil,
  mouvementsAPart,
  mouvementsDe,
  placeParente,
  rayonsDe,
  sansFamille,
} from '../../../../shared/rangement';
import { Bouton } from '../../../ui/bouton/bouton';
import { VignetteExercice } from '../../vignette-exercice/vignette-exercice';
import { LignesExercices } from '../lignes-exercices/lignes-exercices';

const APERCU = 4;
const MATERIELS_CITES = 3;

@Component({
  selector: 'app-rayons',
  imports: [Bouton, LignesExercices, NgIcon, NgTemplateOutlet, TranslatePipe, VignetteExercice],
  providers: [provideIcons({ phosphorArrowLeft, phosphorCaretRight })],
  templateUrl: './rayons.html',
  host: { class: 'block' },
})
export class Rayons {
  readonly place = input.required<Place>();
  readonly selection = input(false, { transform: booleanAttribute });
  readonly choisis = input<number[]>([]);
  readonly choisir = output<ExerciceCatalogue>();
  readonly aller = output<Place>();

  protected readonly imageDuMuscle = imageDuMuscle;
  protected readonly estLAccueil = computed(() => estLAccueil(this.place()));
  protected readonly parente = computed(() => placeParente(this.place()));
  protected readonly muscles = computed(() =>
    this.ordre.groupes().filter((groupe) => groupe !== 'CARDIO'),
  );
  protected readonly titre = computed(() => {
    const { muscle, famille, apart, pratiques } = this.place();
    if (famille) return this.i18n.t(`famille.${famille}`);
    if (apart) return this.i18n.t(`apart.${apart}`);
    const duMuscle = muscle ? this.i18n.t(`muscle.${muscle}`) : '';
    if (!pratiques) return duMuscle;
    if (!muscle) return this.i18n.t('catalogue.tesExercices');
    return this.i18n.t('catalogue.tesExercicesDe', { muscle: duMuscle.toLowerCase() });
  });

  protected readonly faits = computed(() =>
    dejaFaits(this.catalogue.parId(), this.pratiques.fois(), this.place().muscle).map(enLigne),
  );
  protected readonly faitsEnApercu = computed(() => this.faits().slice(0, APERCU));
  protected readonly mouvements = computed(() =>
    mouvementsDe(this.place().muscle ?? '', this.exercices(), this.pratiques.fois()),
  );
  protected readonly nonRanges = computed(() =>
    sansFamille(this.place().muscle ?? '', this.exercices()).map(enLigne),
  );
  protected readonly aPart = computed(() => mouvementsAPart(this.exercices(), this.place().muscle));
  protected readonly lignesAPart = computed(() =>
    aPartDe(this.place().apart ?? '', this.exercices(), this.place().muscle).map(enLigne),
  );
  protected readonly rayons = computed(() =>
    rayonsDe(this.place().famille ?? '', this.exercices(), this.pratiques.fois()),
  );
  protected readonly materiel = linkedSignal<Place, string | null>({
    source: this.place,
    computation: () => null,
  });
  protected readonly rayonsAffiches = computed(() => {
    const materiel = this.materiel();
    return this.rayons().filter((rayon) => !materiel || rayon.materiel === materiel);
  });

  private readonly exercices = computed(() => [...this.catalogue.parId().values()]);
  private readonly entete = viewChild<ElementRef<HTMLElement>>('entete');
  private placeLue: Place | null = null;

  constructor(
    protected readonly pratiques: PratiquesService,
    private catalogue: CatalogueService,
    private i18n: I18nService,
    private ordre: OrdreMuscles,
  ) {
    afterRenderEffect(() => {
      const place = this.place();
      if (this.placeLue && this.placeLue !== place) {
        untracked(this.entete)?.nativeElement.focus({ preventScroll: true });
      }
      this.placeLue = place;
    });
  }

  protected ouvrirLeMouvement(famille: string): void {
    this.aller.emit({ muscle: this.place().muscle, famille });
  }

  protected contenu({ nombre, materiels }: Mouvement): string {
    const cites = materiels
      .slice(0, MATERIELS_CITES)
      .map((materiel) => this.i18n.t(`equip.min.${materiel}`));
    const suite = materiels.length > MATERIELS_CITES ? '…' : '';
    return this.i18n.pluriel('catalogue.contenu', nombre, {
      materiels: cites.join(', ') + suite,
    });
  }
}
