import {
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorMagnifyingGlass,
  phosphorMapPin,
  phosphorSlidersHorizontal,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { ExerciceCatalogue, Salle } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { ExamenService } from '../../../service/examen.service';
import { I18nService } from '../../../service/i18n.service';
import { OrdreMuscles } from '../../../service/ordre-muscles.service';
import { intercepterRetour } from '../../../service/plateforme';
import { PratiquesService } from '../../../service/pratiques.service';
import { LocalizePipe, TranslatePipe } from '../../../service/translate.pipe';
import {
  AUCUN_FILTRE,
  Filtres,
  basculer,
  estVide,
  filtrer,
  nombreDeFiltres,
} from '../../../shared/catalogue';
import { mouvementDuJour } from '../../../shared/gestes';
import {
  ACCUEIL,
  Ligne,
  Place,
  enLigne,
  estLAccueil,
  placeParente,
  selonLaPratique,
} from '../../../shared/rangement';
import { Trouvaille } from '../../../util/recherche';
import { EstradeAchille } from '../../ui/achille/estrade/estrade';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { FiltresCatalogue, ReglageFiltres } from '../filtres-catalogue/filtres-catalogue';
import { LignesExercices } from './lignes-exercices/lignes-exercices';
import { Rayons } from './rayons/rayons';

@Component({
  selector: 'app-catalogue',
  imports: [
    Bouton,
    EstradeAchille,
    Etat,
    LignesExercices,
    LocalizePipe,
    NgIcon,
    Rayons,
    TranslatePipe,
  ],
  providers: [
    provideIcons({
      phosphorMagnifyingGlass,
      phosphorMapPin,
      phosphorSlidersHorizontal,
      phosphorX,
    }),
  ],
  templateUrl: './catalogue.html',
  host: { class: 'block' },
})
export class Catalogue implements OnInit {
  readonly selection = input(false, { transform: booleanAttribute });
  readonly choisis = input<number[]>([]);
  readonly salle = input<Salle | null>(null);
  readonly place = model<Place>(ACCUEIL);
  readonly choisir = output<ExerciceCatalogue>();

  protected readonly filtres = signal<Filtres>(AUCUN_FILTRE);
  protected readonly dansLaSalle = signal(false);
  protected readonly fiches = computed(() => {
    const salle = this.dansLaSalle() ? this.salle() : null;
    if (!salle) return this.catalogue.fiches();
    const faisables = new Set(salle.exercices.map(({ definitionId }) => definitionId));
    return this.catalogue.fiches().filter(({ element }) => faisables.has(element.id));
  });
  protected readonly resultats = computed<Ligne[]>(() => {
    const trouvailles = filtrer(this.fiches(), this.filtres());
    if (this.filtres().texte.trim())
      return trouvailles.map((trouvaille) => this.nommer(trouvaille));
    const exercices = trouvailles.map(({ element }) => element);
    return selonLaPratique(exercices, this.pratiques.fois()).map(enLigne);
  });
  protected readonly total = computed(() => this.resultats().length);
  protected readonly parcourt = computed(() => estVide(this.filtres()) && !this.dansLaSalle());
  protected readonly accueil = computed(() => this.parcourt() && estLAccueil(this.place()));
  protected readonly pret = computed(() => this.catalogue.exercices().etat === 'pret');
  protected readonly nombreDeFiltres = computed(() => nombreDeFiltres(this.filtres()));

  protected readonly duJour = computed(() => {
    const exercices = this.catalogue.exercices();
    return exercices.etat === 'pret' ? mouvementDuJour(exercices.valeur, new Date()) : null;
  });

  private readonly peutReculer = computed(() => this.selection() && !this.accueil());

  constructor(
    protected readonly catalogue: CatalogueService,
    private pratiques: PratiquesService,
    private ordre: OrdreMuscles,
    private dialogue: DialogueService,
    private examen: ExamenService,
    private i18n: I18nService,
    private element: ElementRef<HTMLElement>,
    private injecteur: Injector,
  ) {
    effect((nettoyer) => {
      if (this.peutReculer()) nettoyer(intercepterRetour(() => this.reculer()));
    });
  }

  ngOnInit(): void {
    this.catalogue.charger();
    this.pratiques.charger();
    this.ordre.charger();
  }

  protected ecrire(texte: string): void {
    this.filtres.update((filtres) => ({ ...filtres, texte }));
  }

  protected viser(muscle: string): void {
    this.filtres.update((filtres) => ({ ...filtres, muscles: basculer(filtres.muscles, muscle) }));
  }

  protected toutEffacer(): void {
    this.filtres.set(AUCUN_FILTRE);
    this.dansLaSalle.set(false);
  }

  // WHY: sur la page, le routeur remet lui-même le défilement en place. Dans un panneau, la liste
  // garderait sinon la hauteur où l'on a touché le muscle, et le mouvement s'ouvrirait par le milieu.
  protected aller(place: Place): void {
    this.place.set(place);
    if (!this.selection()) return;
    afterNextRender(() => this.element.nativeElement.scrollIntoView?.({ block: 'start' }), {
      injector: this.injecteur,
    });
  }

  protected ouvrirFiltres(): void {
    this.dialogue.ouvrirFeuille<unknown, ReglageFiltres>(FiltresCatalogue, {
      filtres: this.filtres,
      total: this.total,
    });
  }

  protected examiner(exercice: ExerciceCatalogue): void {
    void this.examen.ouvrir([exercice]);
  }

  private reculer(): void {
    if (this.parcourt()) this.aller(placeParente(this.place()));
    else this.toutEffacer();
  }

  private nommer({ element, noms }: Trouvaille<ExerciceCatalogue>): Ligne {
    const affiche = this.i18n.pick(element.nomFr, element.nomEn);
    return { ...enLigne(element), autreNom: noms.includes(affiche) ? null : noms[0] };
  }
}
