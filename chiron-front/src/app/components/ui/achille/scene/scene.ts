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
import { Atelier } from '../atelier';
import { Etape } from '../deroule';
import { Charge } from '../geste';
import { Manette } from '../manette';
import { MOUVEMENTS, NomDeGeste } from '../mouvements';
import type { Marges, Vue } from '../orbite';

const RALENTI = 0.35;
const PAS_MAXIMAL = 0.1;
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
export class SceneAchille {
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

  protected readonly visible = signal(false);
  protected readonly prise = computed(() => (this.immersive() ? 'touch-none' : 'touch-pan-y'));
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly atelier = signal<Atelier | null>(null);
  private readonly gardiens: (() => void)[] = [];
  private manette: Manette | null = null;
  private image = 0;
  private etapeCourante = -1;
  private aSonTerme = false;
  private precedente = 0;
  private aLEcran = true;
  private fermee = false;

  constructor() {
    afterNextRender(() => void this.ouvrir());
    inject(DestroyRef).onDestroy(() => this.fermer());
    effect(() => {
      const atelier = this.atelier();
      if (!atelier) return;
      atelier.jouer(MOUVEMENTS[this.geste()], this.charge());
      this.etapeCourante = -1;
      this.aSonTerme = false;
      untracked(() => this.presenter(atelier));
      this.demander();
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
      this.enMouvement();
      this.demander();
    });
  }

  reprendreA(etape: number): void {
    this.atelier()?.reprendreA(etape);
    this.etapeCourante = -1;
    this.aSonTerme = false;
    this.demander();
  }

  allerA(avancement: number): void {
    this.atelier()?.allerA(avancement);
    this.demander();
  }

  regarderDepuis(vue: Vue): void {
    this.atelier()?.orbite.regarderDepuis(vue);
    this.demander();
  }

  faireLeTour(enTour: boolean): void {
    this.atelier()?.orbite.faireLeTour(enTour);
    this.demander();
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

  private async ouvrir(): Promise<void> {
    const toile = this.toile().nativeElement;
    try {
      const atelier = await Atelier.ouvrir(toile);
      if (this.fermee) return atelier.fermer();
      atelier.eleverLeSanctuaire();
      this.manette = new Manette(
        toile,
        () => atelier.orbite,
        () => {
          this.tournee.emit();
          this.demander();
        },
      );
      this.surveiller(toile, atelier);
      this.atelier.set(atelier);
    } catch {
      if (!this.fermee) this.indisponible.emit();
    }
  }

  private ajuster(atelier: Atelier): void {
    const toile = this.toile().nativeElement;
    atelier.ajuster(toile.clientWidth, toile.clientHeight, this.marges());
    this.demander();
  }

  private surveiller(toile: HTMLCanvasElement, atelier: Atelier): void {
    const perdu = () => this.indisponible.emit();
    toile.addEventListener('webglcontextlost', perdu);
    this.gardiens.push(() => toile.removeEventListener('webglcontextlost', perdu));

    const tailles = new ResizeObserver(() => this.ajuster(atelier));
    tailles.observe(toile);

    const guetteur = new IntersectionObserver((entrees) => {
      this.aLEcran = entrees.at(-1)!.isIntersecting;
      this.demander();
    });
    guetteur.observe(toile);
    this.gardiens.push(
      () => tailles.disconnect(),
      () => guetteur.disconnect(),
    );
  }

  private demander(): void {
    if (this.image || !this.aLEcran || this.fermee || !this.atelier()) return;
    this.image = requestAnimationFrame((instant) => this.peindre(instant));
  }

  private peindre(maintenant: number): void {
    this.image = 0;
    const atelier = this.atelier();
    if (!atelier || !this.aLEcran) {
      this.precedente = 0;
      return;
    }
    const ecoule = this.precedente ? (maintenant - this.precedente) / 1000 : 0;
    const reste = atelier.finApres(this.repetitions()) - atelier.ecoule;
    const enMouvement = this.enMouvement() && reste > 0;
    const pas = Math.min(ecoule, PAS_MAXIMAL);
    if (ecoule) atelier.tenirLaCadence(pas);
    if (enMouvement) atelier.avancer(Math.min(pas, reste));
    atelier.animerLeDecor(pas);
    atelier.orbite.suivre(pas);
    atelier.peindre();
    this.annoncer(atelier);
    const continuer = enMouvement || atelier.orbite.enMouvement || this.immersive();
    this.precedente = continuer ? maintenant : 0;
    if (!this.visible()) {
      this.visible.set(true);
      this.prete.emit();
    }
    if (continuer) this.demander();
    if (reste <= 0 && !this.aSonTerme) {
      this.aSonTerme = true;
      this.terminee.emit();
    }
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
    this.atelier()?.fermer();
  }
}
