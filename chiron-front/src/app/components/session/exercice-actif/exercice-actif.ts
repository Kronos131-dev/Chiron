import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowsDownUp,
  phosphorCheck,
  phosphorDotsThree,
  phosphorPlus,
  phosphorTrash,
  phosphorTrendDown,
  phosphorWrench,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { DialogueService } from '../../../service/dialogue.service';
import { ExamenService } from '../../../service/examen.service';
import { I18nService } from '../../../service/i18n.service';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { imageDuMuscle } from '../../../shared/catalogue';
import {
  REPS_DE_DEPART,
  auPoidsDuCorps,
  disquesParCote,
  pasDeCharge,
  poidsDeDepart,
  supportDe,
} from '../../../shared/charge';
import { SerieForm } from '../../../shared/exercise-forms';
import { demonstrationDe } from '../../../shared/gestes';
import { bloc } from '../../../shared/seance-active';
import {
  FaconDeNoter,
  chargesDe,
  cleUnitePoids,
  cleUniteReps,
  facteur,
  unRepMax,
} from '../../../shared/soulevement';
import { wodSpec } from '../../../shared/wod-specs';
import { ilYA } from '../../../util/dates';
import { glisserDepuis } from '../../../util/glisser-depuis';
import { EstradeAchille } from '../../ui/achille/estrade/estrade';
import { BarreChargee } from '../../ui/barre-chargee/barre-chargee';
import { Bouton } from '../../ui/bouton/bouton';
import { HaltereCharge } from '../../ui/haltere-charge/haltere-charge';
import { Compteur } from '../../ui/compteur/compteur';
import { ListeVivante } from '../../ui/liste-vivante/liste-vivante';
import { ChoixDuRepere, RepereMachine } from '../../salles/repere-machine/repere-machine';
import { MenuExercice } from '../../shared/menu-exercice/menu-exercice';
import { BoutonVideo } from '../bouton-video/bouton-video';
import { SeanceEnCours } from '../seance-en-cours';
import { DonneesVideoSerie, VideoSerie } from '../video-serie/video-serie';

const CLE_BARRES = 'chiron.barres';
const COURSE_SUR_TAPIS = ['MARCHE_PENTE', 'COURSE'];

function barresMemorisees(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(CLE_BARRES) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

@Component({
  selector: 'app-exercice-actif',
  imports: [
    BarreChargee,
    Bouton,
    BoutonVideo,
    Compteur,
    EstradeAchille,
    HaltereCharge,
    ListeVivante,
    NgIcon,
    TranslatePipe,
  ],
  providers: [
    provideIcons({
      phosphorArrowsDownUp,
      phosphorCheck,
      phosphorDotsThree,
      phosphorPlus,
      phosphorTrash,
      phosphorTrendDown,
      phosphorWrench,
      phosphorX,
    }),
  ],
  templateUrl: './exercice-actif.html',
  host: { class: 'block' },
})
export class ExerciceActif {
  readonly seance = input.required<SeanceEnCours>();
  readonly remplacer = output<void>();
  readonly lancerWod = output<void>();
  readonly lancerCourse = output<void>();

  private readonly carteActive = viewChild<ElementRef<HTMLElement>>('carteActive');
  private readonly barres = signal(barresMemorisees());

  protected readonly exercice = computed(() => this.seance().courant()!);
  protected readonly materiel = computed(() => this.seance().fiche()?.typeEquipement ?? null);
  protected readonly wod = computed(() => wodSpec(this.exercice().wodType));
  protected readonly genre = computed(() => {
    const { cardioType } = this.exercice();
    if (this.wod()) return 'wod';
    if (cardioType === 'COURSE_EXTERIEUR') return 'course';
    return cardioType ? 'cardio' : 'force';
  });
  protected readonly surTapis = computed(() =>
    COURSE_SUR_TAPIS.includes(this.exercice().cardioType ?? ''),
  );
  protected readonly image = computed(() =>
    imageDuMuscle(this.seance().fiche()?.musclePrincipal ?? null),
  );
  protected readonly support = computed(() =>
    this.genre() === 'force' && chargesDe(this.exercice()) ? supportDe(this.materiel()) : null,
  );
  protected readonly enScene = computed(() => {
    const fiche = this.seance().fiche();
    return fiche && demonstrationDe(fiche) ? fiche : null;
  });
  protected readonly disques = computed(() => {
    const support = this.support();
    if (!support || !this.chargeDUnSupport()) return null;
    return disquesParCote(this.chargeDUnSupport(), this.aVide(), support.disques).map(
      ({ poids }) => poids,
    );
  });
  protected readonly disquesLisibles = computed(() =>
    (this.disques() ?? []).map((poids) => this.nombre(poids)).join(' + '),
  );
  protected readonly active = computed(() =>
    this.exercice().series.find(({ id }) => id === this.seance().serieActive()),
  );
  protected readonly charge = computed(
    () => (this.active() ?? this.exercice().series.at(-1))?.poids ?? null,
  );
  protected readonly chargeDUnSupport = computed(() => {
    const charge = this.charge();
    const pourLesDeux = this.unitePoids() === 'charge.kg.total' && this.materiel() === 'HALTERES';
    return charge && pourLesDeux ? charge / 2 : charge;
  });
  protected readonly aVide = computed(
    () => this.barres()[this.exercice().definitionId ?? 0] ?? this.support()?.usuel ?? 0,
  );
  protected readonly pas = computed(() => pasDeCharge(this.materiel()));
  protected readonly poidsDeDepart = computed(() => poidsDeDepart(this.materiel()));
  protected readonly unitePoids = computed(() =>
    this.auPoidsDuCorps() && chargesDe(this.exercice())
      ? 'execution.kgDeLest'
      : cleUnitePoids(this.exercice(), this.seance().fiche()),
  );
  protected readonly uniteReps = computed(() =>
    cleUniteReps(this.exercice(), this.seance().fiche()),
  );
  protected readonly souleve = computed(() => {
    const poids = this.active()?.poids;
    return poids && chargesDe(this.exercice()) === 2 ? poids * 2 : null;
  });
  protected readonly auPoidsDuCorps = computed(() => auPoidsDuCorps(this.materiel()));
  protected readonly repsDeDepart = REPS_DE_DEPART;
  protected readonly derniereFois = computed(() => {
    const { affiche: passage, ailleurs, parSalle } = this.seance().passage();
    const series = passage?.exercice.series?.filter(({ reps }) => reps) ?? [];
    if (!passage || !series.length) return null;
    const uniteDuPassage = this.memeFaconDeNoter(passage.exercice)
      ? 'kg'
      : this.i18n.t(cleUnitePoids(passage.exercice, this.seance().fiche()));
    const charges: { poids: number; reps: number[] }[] = [];
    for (const { poids, reps } of series) {
      if (charges.at(-1)?.poids === (poids ?? 0)) charges.at(-1)!.reps.push(reps!);
      else charges.push({ poids: poids ?? 0, reps: [reps!] });
    }
    const salle = this.nomDeLaSalle(passage.salleId);
    const quand = this.ilYA(passage.quand);
    const autreSalle = salle
      ? this.i18n.t('execution.jamaisIci', { salle, quand })
      : this.i18n.t('execution.jamaisIciSansSalle', { quand });
    const ici = this.i18n.t(parSalle ? 'execution.derniereFoisIci' : 'execution.derniereFois', {
      quand,
    });
    return {
      quand: ailleurs ? autreSalle : ici,
      charges: charges.map(({ poids, reps }) => {
        const repetitions = reps.join(', ');
        return poids
          ? `${this.nombre(poids)}\u00a0${uniteDuPassage} × ${repetitions}`
          : `${repetitions} reps`;
      }),
    };
  });
  protected readonly mieux = computed(() => {
    const { mieux } = this.seance().passage();
    if (!mieux) return null;
    const unite = this.memeFaconDeNoter(mieux)
      ? 'kg'
      : this.i18n.t(cleUnitePoids(mieux, this.seance().fiche()));
    const ailleurs = mieux.salleId !== null && mieux.salleId !== this.seance().salleId();
    const salle = ailleurs ? this.nomDeLaSalle(mieux.salleId) : null;
    const quand = this.ilYA(mieux.quand);
    return {
      serie: `${this.nombre(mieux.poids)}\u00a0${unite} × ${mieux.reps}`,
      precision: salle ? this.i18n.t('execution.mieuxAilleurs', { quand, salle }) : quand,
    };
  });
  protected readonly enSalle = computed(
    () =>
      !!this.seance().salle() &&
      !!this.exercice().definitionId &&
      ['MACHINE', 'POULIE'].includes(this.materiel() ?? ''),
  );
  protected readonly partenaires = computed(() =>
    bloc(this.seance().exercices(), this.exercice()).filter(({ id }) => id !== this.exercice().id),
  );
  protected readonly estimation = computed(() => {
    const serie = this.active();
    const charge = serie && chargesDe(this.exercice()) ? unRepMax(serie) : 0;
    return charge && serie?.reps !== 1 ? Math.round(charge) : null;
  });

  constructor(
    private i18n: I18nService,
    private dialogue: DialogueService,
    private catalogue: CatalogueService,
    private examen: ExamenService,
    private salles: SallesService,
    { nativeElement: hote }: ElementRef<HTMLElement>,
  ) {
    let rangPrecedent: number | null = null;
    afterRenderEffect(() => {
      const rang = this.seance().rang();
      if (rangPrecedent !== null && rang !== rangPrecedent) {
        glisserDepuis(hote, rang > rangPrecedent ? 1 : -1);
      }
      rangPrecedent = rang;
    });
    effect(() => this.seance().chargerLePassage());
    afterRenderEffect(() => {
      const carte = this.carteActive()?.nativeElement;
      if (this.exercice().series.some(({ faite }) => faite)) {
        carte?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  private memeFaconDeNoter(passage: FaconDeNoter): boolean {
    return (
      chargesDe(passage) === chargesDe(this.exercice()) &&
      facteur(passage) === facteur(this.exercice())
    );
  }

  private nomDeLaSalle(id: number | null | undefined): string | null {
    return this.salles.parId(id ?? null)?.nom ?? null;
  }

  private ilYA(date: string): string {
    return ilYA(date, new Date(), this.i18n.lang());
  }

  protected nombre(valeur: number | null | undefined): string {
    return new Intl.NumberFormat(this.i18n.lang(), { maximumFractionDigits: 2 }).format(
      valeur ?? 0,
    );
  }

  protected toucher(serie: SerieForm): void {
    if (serie.faite) this.seance().rouvrir(serie.id);
    else this.seance().serieActive.set(serie.id);
  }

  protected filmer(serie: SerieForm, rang: number): void {
    const { nom, definitionId } = this.exercice();
    this.dialogue.ouvrirFeuille<void, DonneesVideoSerie>(VideoSerie, {
      rang,
      exercice: nom,
      definitionId: definitionId ?? null,
      serie,
      serieDuJournal: null,
      noter: (videoCle) => this.seance().regler(serie.id, { videoCle }),
    });
  }

  protected changerDeSupport(): void {
    const id = this.exercice().definitionId;
    const vides = this.support()?.vides;
    if (!id || !vides) return;
    const rang = vides.indexOf(this.aVide());
    const barres = { ...this.barres(), [id]: vides[(rang + 1) % vides.length] };
    this.barres.set(barres);
    try {
      localStorage.setItem(CLE_BARRES, JSON.stringify(barres));
    } catch {
      return;
    }
  }

  protected examiner(): void {
    const courante = this.seance().fiche()!;
    const fiches = this.seance()
      .exercices()
      .flatMap(({ definitionId }) => this.catalogue.parId().get(definitionId ?? 0) ?? []);
    void this.examen.ouvrir(fiches, { rang: fiches.indexOf(courante), disques: this.disques() });
  }

  protected ouvrirLeMenu(): void {
    this.dialogue
      .ouvrirFeuille<string>(MenuExercice, {
        liste: this.seance(),
        id: this.exercice().id,
        enSalle: this.enSalle(),
      })
      .closed.subscribe((choix) => {
        if (choix === 'remplacer') this.remplacer.emit();
        if (choix === 'repere') this.noterLeRepere();
      });
  }

  protected noterLeRepere(): void {
    const { nom, definitionId } = this.exercice();
    const { id } = this.seance().salle()!;
    this.dialogue
      .ouvrirFeuille<ChoixDuRepere>(RepereMachine, {
        exercice: nom,
        repere: this.seance().repere(),
        retirable: false,
      })
      .closed.subscribe((choix) => {
        if (choix?.type === 'noter') this.salles.ranger(id, definitionId!, choix.repere);
      });
  }
}
