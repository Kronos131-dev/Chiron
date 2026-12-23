import { Component, booleanAttribute, computed, input, model } from '@angular/core';
import { line } from 'd3-shape';
import { TranslatePipe } from '../../../service/translate.pipe';
import { CleMesure, PointDeMesure, mesure } from '../../../shared/sante';
import { LectureSante } from '../lecture-sante';

const HAUTEUR = 100;
const MARGE_LIGNE = 0.15;

@Component({
  selector: 'app-graphe-mesure',
  imports: [TranslatePipe],
  templateUrl: './graphe-mesure.html',
  host: { class: 'relative block', '[class]': 'teinte()' },
})
export class GrapheMesure {
  readonly cle = input.required<CleMesure>();
  readonly points = input.required<PointDeMesure[]>();
  readonly moyenne = input<number | null>(null);
  readonly interactif = input(false, { transform: booleanAttribute });
  readonly choisi = model<string | null>(null);

  protected readonly teinte = computed(() => mesure(this.cle()).teinte);
  protected readonly enBarres = computed(() => mesure(this.cle()).forme === 'barres');
  private readonly echelle = computed(() => {
    const connues = this.points()
      .map(({ valeur }) => valeur)
      .filter((valeur) => valeur !== null);
    if (this.enBarres()) return { bas: 0, haut: Math.max(1, ...connues) };
    if (!connues.length) return { bas: 0, haut: 1 };
    const [bas, haut] = [Math.min(...connues), Math.max(...connues)];
    const marge = (haut - bas || 2) * MARGE_LIGNE;
    return { bas: bas - marge, haut: haut + marge };
  });
  protected readonly barres = computed(() =>
    this.points().map(({ jour, valeur }) => ({
      jour,
      hauteur: valeur ? Math.max(2, this.part(valeur) * HAUTEUR) : 0,
      estompee: this.interactif() && this.choisi() !== null && jour !== this.choisi(),
    })),
  );
  protected readonly trace = computed(() => {
    const points = this.points();
    return (
      line<PointDeMesure>()
        .defined(({ valeur }) => valeur !== null)
        .x((_, rang) => this.abscisse(rang))
        .y(({ valeur }) => HAUTEUR * (1 - this.part(valeur ?? 0)))(points) ?? ''
    );
  });
  protected readonly hauteurMoyenne = computed(() => {
    const moyenne = this.moyenne();
    if (moyenne === null) return null;
    const part = this.part(moyenne);
    return part >= 0 && part <= 1 ? part * 100 : null;
  });
  protected readonly rang = computed(() => {
    const rang = this.points().findIndex(({ jour }) => jour === this.choisi());
    return rang < 0 ? this.points().length - 1 : rang;
  });
  protected readonly repere = computed(() => {
    const point = this.points()[this.rang()];
    if (!point || point.valeur === null || this.enBarres()) return null;
    return { gauche: this.abscisse(this.rang()), bas: this.part(point.valeur) * 100 };
  });
  protected readonly lecture = computed(() => {
    const point = this.points()[this.rang()];
    return point
      ? `${this.lire.jour(point.jour)}, ${this.lire.avecUnite(this.cle(), point.valeur)}`
      : '';
  });

  constructor(protected lire: LectureSante) {}

  protected choisirLeRang(evenement: Event): void {
    this.choisir(Number((evenement.target as HTMLInputElement).value));
  }

  protected survoler({ pointerType, offsetX, target }: PointerEvent): void {
    const largeur = (target as HTMLElement).clientWidth;
    if (pointerType !== 'mouse' || !largeur) return;
    this.choisir(Math.floor((offsetX / largeur) * this.points().length));
  }

  private choisir(rang: number): void {
    const point = this.points()[rang];
    if (point) this.choisi.set(point.jour);
  }

  private abscisse(rang: number): number {
    return ((rang + 0.5) / this.points().length) * 100;
  }

  private part(valeur: number): number {
    const { bas, haut } = this.echelle();
    return (valeur - bas) / (haut - bas);
  }
}
