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
  viewChild,
} from '@angular/core';
import { Chaleurs } from '../../../../shared/statue';
import { Atelier } from '../atelier';
import { Charge } from '../geste';
import { MOUVEMENTS, NomDeGeste } from '../mouvements';

const RADIANS_PAR_PIXEL = 0.009;
const RALENTI = 0.35;
const PAS_MAXIMAL = 0.1;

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
  readonly prete = output<void>();
  readonly indisponible = output<void>();

  protected readonly visible = signal(false);
  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  private readonly atelier = signal<Atelier | null>(null);
  private readonly gardiens: (() => void)[] = [];
  private image = 0;
  private precedente = 0;
  private aLEcran = true;
  private fermee = false;
  private doigt: { id: number; x: number } | null = null;

  constructor() {
    afterNextRender(() => void this.ouvrir());
    inject(DestroyRef).onDestroy(() => this.fermer());
    effect(() => {
      this.atelier()?.jouer(MOUVEMENTS[this.geste()], this.charge());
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

  protected saisir(evenement: PointerEvent): void {
    this.doigt = { id: evenement.pointerId, x: evenement.clientX };
    this.toile().nativeElement.setPointerCapture?.(evenement.pointerId);
  }

  protected tourner(evenement: PointerEvent): void {
    const atelier = this.atelier();
    if (!atelier || this.doigt?.id !== evenement.pointerId) return;
    atelier.azimut -= (evenement.clientX - this.doigt.x) * RADIANS_PAR_PIXEL;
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
    if (enMouvement) atelier.avancer(Math.min(ecoule, PAS_MAXIMAL));
    atelier.peindre();
    this.precedente = enMouvement ? instant : 0;
    if (!this.visible()) {
      this.visible.set(true);
      this.prete.emit();
    }
    if (enMouvement) this.demander();
  }

  private fermer(): void {
    this.fermee = true;
    cancelAnimationFrame(this.image);
    this.gardiens.forEach((lacher) => lacher());
    this.atelier()?.fermer();
  }
}
