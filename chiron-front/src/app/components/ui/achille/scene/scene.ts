import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Chaleurs } from '../../../../shared/statue';
import { enDefilement } from '../../../../util/defilement';
import type { Atelier } from '../atelier';
import { Etape } from '../deroule';
import { Charge } from '../geste';
import { Manette } from '../manette';
import { MOUVEMENTS, NomDeGeste } from '../mouvements';
import type { Marges, Vue } from '../orbite';
import { Locataire, Plateau } from '../plateau';

const RALENTI = 0.35;
const PAS_MAXIMAL = 0.1;
const PAS_MINIMAL_MS = 15;
const PATIENCE_MS = 60_000;
const PART_A_VOIR = 0.5;
const SANS_LA_BARRE_DE_NAVIGATION = '0px 0px -80px';
const SANS_MARGE: Marges = { haut: 0, bas: 0 };

export interface Demonstration {
  etapes: Etape[];
  trajectoire: boolean;
  duree: number;
}

@Component({
  selector: 'app-scene-achille',
  templateUrl: './scene.html',
  host: { class: 'block' },
})
export class SceneAchille implements Locataire {
  readonly geste = input.required<NomDeGeste>();
  readonly charge = input.required<Charge>();
  readonly libelle = input.required<string>();
  readonly chaleurs = input<Chaleurs>({});
  readonly enMouvement = input(true);
  readonly ralenti = input(false);
  readonly trajectoire = input(false);
  readonly repetitions = input(Infinity);
  readonly reprise = input(0);
  readonly disques = input<number[] | null>(null);
  readonly marges = input<Marges>(SANS_MARGE);
  readonly immersive = input(false, { transform: booleanAttribute });
  readonly prete = output<void>();
  readonly indisponible = output<void>();
  readonly chargee = output<Demonstration>();
  readonly etape = output<number>();
  readonly avancement = output<number>();
  readonly tournee = output<void>();
  readonly terminee = output<void>();
  readonly assoupie = output<void>();

  protected readonly visible = signal(false);
  protected readonly prise = computed(() => (this.immersive() ? 'touch-none' : 'touch-pan-y'));
  private readonly cadre = viewChild.required<ElementRef<HTMLElement>>('cadre');
  private readonly plateau = inject(Plateau);
  private readonly atelier = signal<Atelier | null>(null);
  private readonly gardiens: (() => void)[] = [];
  private manette: Manette | null = null;
  private image = 0;
  private etapeCourante = -1;
  private aSonTerme = false;
  private precedente = 0;
  private derniereAttention = 0;
  private aLEcran = true;
  private enVue = true;
  private fermee = false;
  private compilations = 0;

  constructor() {
    afterNextRender(() => void this.plateau.louer(this));
    inject(DestroyRef).onDestroy(() => this.fermer());
    effect(() => {
      const atelier = this.atelier();
      if (!atelier) return;
      atelier.jouer(MOUVEMENTS[this.geste()], this.charge());
      this.etapeCourante = -1;
      this.aSonTerme = false;
      untracked(() => this.presenter(atelier));
      void this.compiler(atelier);
    });
    effect(() => {
      if (!this.reprise()) return;
      untracked(() => this.reprendreA(0));
    });
    effect(() => {
      this.atelier()?.lester(this.disques());
      this.demander();
    });
    effect(() => {
      this.atelier()?.montrerLaTrajectoire(this.trajectoire());
      this.demander();
    });
    effect(() => {
      this.atelier()?.chauffer(this.chaleurs());
      this.demander();
    });
    effect(() => {
      const atelier = this.atelier();
      this.marges();
      if (atelier) this.ajuster(atelier);
    });
    effect(() => {
      const atelier = this.atelier();
      if (atelier) atelier.vitesse = this.ralenti() ? RALENTI : 1;
      if (this.enMouvement()) this.eveiller();
      else this.demander();
    });
  }

  reprendreA(etape: number): void {
    this.atelier()?.reprendreA(etape);
    this.etapeCourante = -1;
    this.aSonTerme = false;
    this.eveiller();
  }

  allerA(avancement: number): void {
    this.atelier()?.allerA(avancement);
    this.eveiller();
  }

  regarderDepuis(vue: Vue): void {
    this.atelier()?.orbite.regarderDepuis(vue);
    this.eveiller();
  }

  faireLeTour(enTour: boolean): void {
    this.atelier()?.orbite.faireLeTour(enTour);
    this.eveiller();
  }

  protected poser(evenement: PointerEvent): void {
    this.manette?.poser(evenement);
  }

  protected glisser(evenement: PointerEvent): void {
    this.manette?.glisser(evenement);
  }

  protected lever(evenement: PointerEvent): void {
    this.manette?.lever(evenement);
  }

  protected abandonner(evenement: PointerEvent): void {
    this.manette?.abandonner(evenement);
  }

  protected rouler(evenement: WheelEvent): void {
    if (this.immersive()) this.manette?.rouler(evenement);
  }

  protected taper(evenement: KeyboardEvent): void {
    this.manette?.taper(evenement);
  }

  private presenter(atelier: Atelier): void {
    if (!this.repetitions()) atelier.allerAuMomentFort();
    if (this.immersive() && this.enMouvement()) atelier.orbite.entrer();
    this.chargee.emit({
      etapes: atelier.etapes,
      trajectoire: atelier.aUneTrajectoire,
      duree: atelier.duree,
    });
  }

  get hote(): HTMLElement {
    return this.cadre().nativeElement;
  }

  recevoir(atelier: Atelier): void {
    if (!this.manette) this.prendreEnMain();
    this.atelier.set(atelier);
  }

  ceder(): void {
    cancelAnimationFrame(this.image);
    this.image = 0;
    this.precedente = 0;
    this.atelier.set(null);
    this.visible.set(false);
  }

  repeindre(redimensionnee: boolean): void {
    const atelier = this.atelier();
    if (!atelier) return;
    if (redimensionnee) this.ajuster(atelier);
    if (this.visible()) atelier.peindre();
  }

  renoncer(): void {
    this.indisponible.emit();
  }

  private prendreEnMain(): void {
    this.manette = new Manette(
      this.hote,
      () => this.atelier()?.orbite ?? null,
      () => {
        this.tournee.emit();
        this.eveiller();
      },
    );
    this.surveiller(this.hote);
  }

  private ajuster(atelier: Atelier): void {
    atelier.ajuster(this.hote.clientWidth, this.hote.clientHeight, this.marges());
    this.demander();
  }

  private surveiller(cadre: HTMLElement): void {
    const tailles = new ResizeObserver(() => {
      const atelier = this.atelier();
      if (atelier) this.ajuster(atelier);
    });
    tailles.observe(cadre);

    const guetteur = new IntersectionObserver(
      (entrees) => {
        const { isIntersecting, intersectionRatio } = entrees.at(-1)!;
        this.aLEcran = isIntersecting;
        this.enVue = intersectionRatio >= PART_A_VOIR;
        this.eveiller();
      },
      { rootMargin: SANS_LA_BARRE_DE_NAVIGATION, threshold: [0, PART_A_VOIR] },
    );
    guetteur.observe(cadre);
    const revenir = () => this.eveiller();
    document.addEventListener('visibilitychange', revenir);
    this.gardiens.push(
      () => tailles.disconnect(),
      () => guetteur.disconnect(),
      () => document.removeEventListener('visibilitychange', revenir),
    );
  }

  private async compiler(atelier: Atelier): Promise<void> {
    this.compilations++;
    await atelier.compiler().catch(() => undefined);
    this.compilations--;
    this.eveiller();
  }

  private eveiller(): void {
    this.derniereAttention = performance.now();
    this.demander();
  }

  private demander(): void {
    if (this.image || !this.aLEcran || this.fermee || this.compilations || !this.atelier()) return;
    this.image = requestAnimationFrame((instant) => this.peindre(instant));
  }

  private peindre(maintenant: number): void {
    this.image = 0;
    const atelier = this.atelier();
    if (!atelier || !this.aLEcran) {
      this.precedente = 0;
      return;
    }
    if (this.doitPatienter(maintenant)) return this.demander();
    const ecoule = this.precedente ? (maintenant - this.precedente) / 1000 : 0;
    const reste = atelier.finApres(this.repetitions()) - atelier.ecoule;
    const enMouvement = this.enMouvement() && this.enVue && reste > 0;
    const pas = Math.min(ecoule, PAS_MAXIMAL);
    if (ecoule) atelier.tenirLaCadence(pas);
    if (enMouvement) atelier.avancer(Math.min(pas, reste));
    atelier.animerLeDecor(pas);
    atelier.orbite.suivre(pas);
    atelier.peindre();
    this.annoncer(atelier);
    // WHY: un geste qui boucle sans fin garde la carte graphique et l'écran au travail, même téléphone posé.
    // Sans toucher depuis une minute, plus personne ne regarde : Achille s'arrête là où il en est.
    const assoupie = maintenant - this.derniereAttention > PATIENCE_MS;
    const continuer = !assoupie && (enMouvement || atelier.orbite.enMouvement || this.immersive());
    this.precedente = continuer ? maintenant : 0;
    if (!this.visible()) {
      this.visible.set(true);
      this.prete.emit();
    }
    if (continuer) this.demander();
    if (assoupie && enMouvement) this.assoupie.emit();
    if (reste <= 0 && !this.aSonTerme) {
      this.aSonTerme = true;
      this.terminee.emit();
    }
  }

  // WHY: dessiner le corps prend à la carte graphique le temps d'une image. Pendant un défilement, c'est
  // celle de la page qui manque, et elle saute sous le doigt : Achille retient donc son geste.
  private doitPatienter(maintenant: number): boolean {
    if (enDefilement()) {
      this.precedente = 0;
      return true;
    }
    return !!this.precedente && maintenant - this.precedente < PAS_MINIMAL_MS;
  }

  private annoncer(atelier: Atelier): void {
    if (this.immersive()) this.avancement.emit(atelier.avancement);
    const etape = atelier.moment?.etape ?? -1;
    if (etape === this.etapeCourante) return;
    this.etapeCourante = etape;
    this.etape.emit(etape);
  }

  private fermer(): void {
    this.fermee = true;
    cancelAnimationFrame(this.image);
    this.gardiens.forEach((lacher) => lacher());
    this.atelier.set(null);
    this.plateau.rendre(this);
  }
}
