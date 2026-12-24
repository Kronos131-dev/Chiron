import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, booleanAttribute, computed, input, model, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorDotsSixVertical,
  phosphorDotsThree,
  phosphorPlus,
  phosphorTrendDown,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { ChironApi, ExerciceDefinitionDto } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  BlockType,
  DegressifForm,
  ExerciceForm,
  SerieForm,
  makeEmptyDegressif,
  makeEmptyExercice,
} from '../../../shared/exercise-forms';
import {
  ListeModifiable,
  ajouterSerie,
  avecUnePremiereSerie,
  commeLaDerniereFois,
  delier,
  deplacer,
  lierAuSuivant,
  modifierExercice,
  nouvelExercice,
  reglerDegressifs,
  reglerSerie,
  retirerSerie,
  sansBlocSolitaire,
  suitLePrecedent,
} from '../../../shared/seance-active';
import { cleUnitePoids, cleUniteReps } from '../../../shared/soulevement';
import { wodSpec } from '../../../shared/wod-specs';
import { Bouton } from '../../ui/bouton/bouton';
import { CaseNombre } from '../../ui/case-nombre/case-nombre';
import { ExercisePickerComponent } from '../exercise-picker/exercise-picker';
import { MenuExercice } from '../menu-exercice/menu-exercice';
import { VignetteExercice } from '../vignette-exercice/vignette-exercice';

type Mesure = 'poids' | 'reps' | 'dureeMin' | 'allureKmh' | 'pentePct' | 'distanceM';

interface Colonne {
  mesure: Mesure;
  unite: string;
  libelle: string;
}

const FORCE: Colonne[] = [
  { mesure: 'poids', unite: 'exCard.kg', libelle: 'exCard.weightKg' },
  { mesure: 'reps', unite: 'execution.reps', libelle: 'execution.repetitions' },
];
const SUR_TAPIS: Colonne[] = [
  { mesure: 'dureeMin', unite: 'editeur.min', libelle: 'exCard.durationMin' },
  { mesure: 'allureKmh', unite: 'editeur.kmh', libelle: 'exCard.speedKmh' },
  { mesure: 'pentePct', unite: 'editeur.pente', libelle: 'exCard.inclinePct' },
];
const DISTANCE: Colonne[] = [
  { mesure: 'dureeMin', unite: 'editeur.min', libelle: 'exCard.durationMin' },
  { mesure: 'distanceM', unite: 'editeur.metres', libelle: 'exCard.distanceM' },
];
const WOD: Colonne[] = [{ mesure: 'reps', unite: 'exCard.wodRounds', libelle: 'exCard.wodRounds' }];

@Component({
  selector: 'app-editeur-exercices',
  imports: [
    Bouton,
    CaseNombre,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ExercisePickerComponent,
    NgIcon,
    TranslatePipe,
    VignetteExercice,
  ],
  providers: [
    provideIcons({
      phosphorDotsSixVertical,
      phosphorDotsThree,
      phosphorPlus,
      phosphorTrendDown,
      phosphorX,
    }),
  ],
  templateUrl: './editeur-exercices.html',
  host: { class: 'block' },
})
export class EditeurExercices implements ListeModifiable {
  readonly exercices = model.required<ExerciceForm[]>();
  readonly dejaFaits = input(false, { transform: booleanAttribute });

  protected readonly selecteurOuvert = signal(false);
  protected readonly aRemplacer = signal<ExerciceForm | null>(null);
  private readonly ajoutes = signal<ExerciceForm['id'][]>([]);
  private readonly serieVisee = signal<SerieForm['id'] | null>(null);
  protected readonly choisis = computed(() =>
    this.exercices().filter(({ id }) => this.ajoutes().includes(id)),
  );

  protected readonly wodSpec = wodSpec;

  constructor(
    protected readonly catalogue: CatalogueService,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {
    catalogue.charger();
  }

  protected colonnes({ cardioType, wodType }: ExerciceForm): Colonne[] {
    if (wodType) return this.dejaFaits() ? WOD : [];
    if (cardioType === 'COURSE_EXTERIEUR') return this.dejaFaits() ? DISTANCE : [];
    if (cardioType === 'MARCHE_PENTE' || cardioType === 'COURSE') return SUR_TAPIS;
    return cardioType ? DISTANCE : FORCE;
  }

  protected unite({ mesure, unite }: Colonne, exercice: ExerciceForm): string {
    const fiche = this.catalogue.parId().get(exercice.definitionId ?? 0) ?? null;
    if (mesure === 'poids') return cleUnitePoids(exercice, fiche);
    return mesure === 'reps' && !exercice.wodType ? cleUniteReps(exercice, fiche) : unite;
  }

  protected gabarit(colonnes: Colonne[]): string {
    return `1.5rem repeat(${colonnes.length}, minmax(0, 1fr)) 2.75rem`;
  }

  protected fiche({ definitionId, nom }: ExerciceForm) {
    return (
      this.catalogue.parId().get(definitionId ?? 0) ?? {
        id: 0,
        photo: false,
        nomEn: nom,
        musclePrincipal: null,
        musclesSecondaires: [],
        typeEquipement: null,
        mouvement: null,
      }
    );
  }

  protected estEnchaine(rang: number): boolean {
    return suitLePrecedent(this.exercices(), rang);
  }

  protected rangVise({ series }: ExerciceForm): number {
    const vise = series.findIndex(({ id }) => id === this.serieVisee());
    return vise >= 0 ? vise : series.length - 1;
  }

  protected viser(serie: SerieForm['id']): void {
    this.serieVisee.set(serie);
  }

  protected regler(
    exercice: ExerciceForm['id'],
    serie: SerieForm['id'],
    mesure: Mesure,
    valeur: number | null,
  ): void {
    this.modifier(exercice, (e) => reglerSerie(e, serie, { [mesure]: valeur }));
  }

  protected ajouterSerie(exercice: ExerciceForm['id']): void {
    this.modifier(exercice, ajouterSerie);
  }

  protected retirerSerie(exercice: ExerciceForm['id'], serie: SerieForm['id']): void {
    this.modifier(exercice, (e) => retirerSerie(e, serie));
  }

  protected ajouterDegressif(exercice: ExerciceForm): void {
    const serie = exercice.series[this.rangVise(exercice)];
    this.modifier(exercice.id, (e) =>
      reglerDegressifs(e, serie.id, (liste) => [...liste, makeEmptyDegressif()]),
    );
  }

  protected reglerDegressif(
    exercice: ExerciceForm['id'],
    serie: SerieForm['id'],
    degressif: DegressifForm['id'],
    changement: Partial<DegressifForm>,
  ): void {
    this.modifier(exercice, (e) =>
      reglerDegressifs(e, serie, (liste) =>
        liste.map((d) => (d.id === degressif ? { ...d, ...changement } : d)),
      ),
    );
  }

  protected retirerDegressif(
    exercice: ExerciceForm['id'],
    serie: SerieForm['id'],
    degressif: DegressifForm['id'],
  ): void {
    this.modifier(exercice, (e) =>
      reglerDegressifs(e, serie, (liste) => liste.filter(({ id }) => id !== degressif)),
    );
  }

  protected deposer({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    if (previousIndex !== currentIndex) this.deplacer(previousIndex, currentIndex);
  }

  protected ouvrirLeMenu(exercice: ExerciceForm): void {
    this.dialogue
      .ouvrirFeuille<string>(MenuExercice, { liste: this, id: exercice.id })
      .closed.subscribe((choix) => {
        if (choix === 'remplacer') this.ouvrirLeSelecteur(exercice);
      });
  }

  ouvrirLeSelecteur(aRemplacer: ExerciceForm | null = null): void {
    this.ajoutes.set([]);
    this.aRemplacer.set(aRemplacer);
    this.selecteurOuvert.set(true);
  }

  protected fermerLeSelecteur(): void {
    this.selecteurOuvert.set(false);
    this.aRemplacer.set(null);
  }

  protected ajouter(definition: ExerciceDefinitionDto | null): void {
    const remplace = this.aRemplacer();
    const exercice = definition
      ? nouvelExercice(definition, this.i18n.pick(definition.nomFr, definition.nomEn))
      : avecUnePremiereSerie(makeEmptyExercice(this.i18n.t('execution.exerciceLibre')), null);
    this.exercices.update((liste) =>
      remplace ? modifierExercice(liste, remplace.id, () => exercice) : [...liste, exercice],
    );
    if (definition) this.reprendreLaDerniereFois(exercice.id, definition.id);
    if (remplace || !definition) this.fermerLeSelecteur();
    else this.ajoutes.update((liste) => [...liste, exercice.id]);
  }

  changer(id: ExerciceForm['id'], changement: Partial<ExerciceForm>): void {
    this.modifier(id, (exercice) => ({ ...exercice, ...changement }));
  }

  deplacer(depuis: number, vers: number): void {
    this.exercices.update((liste) => sansBlocSolitaire(deplacer(liste, depuis, vers)));
  }

  lierAuSuivant(id: ExerciceForm['id'], type: BlockType): void {
    this.exercices.update((liste) => lierAuSuivant(liste, id, type));
  }

  delier(blocId: number): void {
    this.exercices.update((liste) => delier(liste, blocId));
  }

  retirer(id: ExerciceForm['id']): void {
    this.exercices.update((liste) => sansBlocSolitaire(liste.filter((e) => e.id !== id)));
  }

  private modifier(
    id: ExerciceForm['id'],
    changement: (exercice: ExerciceForm) => ExerciceForm,
  ): void {
    this.exercices.update((liste) => modifierExercice(liste, id, changement));
  }

  private reprendreLaDerniereFois(id: ExerciceForm['id'], definitionId: number): void {
    this.api.getPassagePrecedent(definitionId).subscribe({
      next: (passage) => {
        if (passage) this.modifier(id, (e) => commeLaDerniereFois(e, passage.exercice));
      },
      error: () => undefined,
    });
  }
}
