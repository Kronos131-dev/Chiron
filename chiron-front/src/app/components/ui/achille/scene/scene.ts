import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Chaleurs } from '../../../../shared/statue';
import { Atelier, Vue } from '../atelier';
import { Etape } from '../deroule';
import { Charge } from '../geste';
import { MOUVEMENTS, NomDeGeste } from '../mouvements';

const RADIANS_PAR_PIXEL = 0.009;
const RALENTI = 0.35;
const PAS_MAXIMAL = 0.1;

export interface Demonstration {
  etapes: Etape[];
  trajectoire: boolean;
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
  readonly vue = input<Vue>('conseillee');
  readonly prete = output<void>();
  readonly indisponible = output<void>();
  readonly chargee = output<Demonstration>();
  readonly etape = output<number>();
  readonly tournee = output<void>();

  protected readonly visible = signal(false);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly atelier = signal<Atelier | null>(null);
  private readonly gardiens: (() => void)[] = [];
  private image = 0;
  private etapeCourante = -1;
  private precedente = 0;
  private aLEcran = true;
  private fermee = false;
  private doigt: { id: number; x: number } | null = null;

  constructor() {
    afterNextRender(() => void this.ouvrir());
    inject(DestroyRef).onDestroy(() => this.fermer());
    effect(() => {
      const atelier = this.atelier();
      if (!atelier) return;
      atelier.jouer(MOUVEMENTS[this.geste()], this.charge());
      this.etapeCourante = -1;
      untracked(() =>
        this.chargee.emit({ etapes: atelier.etapes, trajectoire: atelier.aUneTrajectoire }),
      );
      this.demander();
    });
    effect(() => {
      this.atelier()?.montrerLaTrajectoire(this.trajectoire());
      this.demander();
    });
    effect(() => {
      this.atelier()?.regarderDepuis(this.vue());
      this.demander();
    });
    effect(() => {
      this.atelier()?.chauffer(this.chaleurs());
      this.demander();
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
    this.demander();
  }

  protected saisir(evenement: PointerEvent): void {
    this.doigt = { id: evenement.pointerId, x: evenement.clientX };
    this.toile().nativeElement.setPointerCapture?.(evenement.pointerId);
  }

  protected tourner(evenement: PointerEvent): void {
    const atelier = this.atelier();
    if (!atelier || this.doigt?.id !== evenement.pointerId) return;
    atelier.tourner((this.doigt.x - evenement.clientX) * RADIANS_PAR_PIXEL);
    this.tournee.emit();
    this.doigt.x = evenement.clientX;
    this.demander();
  }

  protected lacher(): void {
    this.doigt = null;
  }

  private async ouvrir(): Promise<void> {
    const toile = this.toile().nativeElement;
    try {
      const atelier = await Atelier.ouvrir(toile);
      if (this.fermee) return atelier.fermer();
      this.surveiller(toile, atelier);
      this.atelier.set(atelier);
    } catch {
      if (!this.fermee) this.indisponible.emit();
    }
  }

  private surveiller(toile: HTMLCanvasElement, atelier: Atelier): void {
    const perdu = () => this.indisponible.emit();
    toile.addEventListener('webglcontextlost', perdu);
    this.gardiens.push(() => toile.removeEventListener('webglcontextlost', perdu));

    const tailles = new ResizeObserver(() => {
      atelier.ajuster(toile.clientWidth, toile.clientHeight);
      this.demander();
    });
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

  private peindre(instant: number): void {
    this.image = 0;
    const atelier = this.atelier();
    if (!atelier || !this.aLEcran) {
      this.precedente = 0;
      return;
    }
    const ecoule = this.precedente ? (instant - this.precedente) / 1000 : 0;
    const enMouvement = this.enMouvement();
    const pas = Math.min(ecoule, PAS_MAXIMAL);
    if (enMouvement) atelier.avancer(pas);
    atelier.suivreLeRegard(pas);
    atelier.peindre();
    this.annoncer(atelier);
    const continuer = enMouvement || atelier.enRotation;
    this.precedente = continuer ? instant : 0;
    if (!this.visible()) {
      this.visible.set(true);
      this.prete.emit();
    }
    if (continuer) this.demander();
  }

  private annoncer(atelier: Atelier): void {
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
