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
import type { Atelier } from '../atelier';
import { Charge, Compte } from '../geste';
import { Manette } from '../manette';
import { MOUVEMENTS, NomDeGeste } from '../mouvements';
import type { Marges } from '../orbite';
import { Locataire, Plateau } from '../plateau';

const PAS_MAXIMAL = 0.1;
const PAS_MINIMAL_MS = 15;
const PATIENCE_MS = 60_000;
const SANS_MARGE: Marges = { haut: 0, bas: 0 };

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
  readonly disques = input<number[] | null>(null);
  readonly marges = input<Marges>(SANS_MARGE);
  readonly prete = output<void>();
  readonly indisponible = output<void>();
  readonly assoupie = output<void>();
  readonly compte = output<Compte | null>();

  protected readonly visible = signal(false);
  private readonly cadre = viewChild.required<ElementRef<HTMLElement>>('cadre');
  private readonly plateau = inject(Plateau);
  private readonly atelier = signal<Atelier | null>(null);
  private readonly gardiens: (() => void)[] = [];
  private manette: Manette | null = null;
  private image = 0;
  private precedente = 0;
  private derniereAttention = 0;
  private fermee = false;
  private compilations = 0;
  private compteAffiche: Compte | null = null;

  constructor() {
    afterNextRender(() => void this.plateau.louer(this));
    inject(DestroyRef).onDestroy(() => this.fermer());
    effect(() => {
      const atelier = this.atelier();
      if (!atelier) return;
      atelier.jouer(MOUVEMENTS[this.geste()], this.charge());
      if (!untracked(this.enMouvement)) atelier.allerAuMomentFort();
      void this.compiler(atelier);
    });
    effect(() => {
      this.atelier()?.lester(this.disques());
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
      if (this.enMouvement()) this.eveiller();
      else this.demander();
    });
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
    this.manette?.rouler(evenement);
  }

  protected taper(evenement: KeyboardEvent): void {
    this.manette?.taper(evenement);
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

  renoncer(): void {
    this.indisponible.emit();
  }

  private prendreEnMain(): void {
    this.manette = new Manette(
      this.hote,
      () => this.atelier()?.orbite ?? null,
      () => this.eveiller(),
    );
    const tailles = new ResizeObserver(() => {
      const atelier = this.atelier();
      if (atelier) this.ajuster(atelier);
    });
    tailles.observe(this.hote);
    this.gardiens.push(() => tailles.disconnect());
  }

  private ajuster(atelier: Atelier): void {
    atelier.ajuster(this.hote.clientWidth, this.hote.clientHeight, this.marges());
    this.demander();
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
    if (this.image || this.fermee || this.compilations || !this.atelier()) return;
    this.image = requestAnimationFrame((instant) => this.peindre(instant));
  }

  private peindre(maintenant: number): void {
    this.image = 0;
    const atelier = this.atelier();
    if (!atelier) return;
    if (this.precedente && maintenant - this.precedente < PAS_MINIMAL_MS) return this.demander();
    const ecoule = this.precedente ? (maintenant - this.precedente) / 1000 : 0;
    const pas = Math.min(ecoule, PAS_MAXIMAL);
    const enMouvement = this.enMouvement();
    if (ecoule) atelier.tenirLaCadence(pas);
    if (enMouvement) atelier.avancer(pas);
    atelier.orbite.suivre(pas);
    atelier.peindre();
    this.compter(atelier.moment?.compte ?? null);
    // WHY: un geste qui boucle sans fin garde la carte graphique et l'écran au travail, même téléphone posé.
    // Sans toucher depuis une minute, plus personne ne regarde : Achille s'arrête là où il en est.
    const assoupie = maintenant - this.derniereAttention > PATIENCE_MS;
    const continuer = !assoupie && (enMouvement || atelier.orbite.enMouvement);
    this.precedente = continuer ? maintenant : 0;
    if (!this.visible()) {
      this.visible.set(true);
      this.prete.emit();
    }
    if (continuer) this.demander();
    else if (enMouvement) this.assoupie.emit();
  }

  private compter(compte: Compte | null): void {
    if (compte === this.compteAffiche) return;
    this.compteAffiche = compte;
    this.compte.emit(compte);
  }

  private fermer(): void {
    this.fermee = true;
    cancelAnimationFrame(this.image);
    this.gardiens.forEach((lacher) => lacher());
    this.atelier.set(null);
    this.plateau.rendre(this);
  }
}
