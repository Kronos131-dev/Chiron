import { Component, computed, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorBezierCurve,
  phosphorCornersOut,
  phosphorGauge,
  phosphorPause,
  phosphorPlay,
} from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../../service/translate.pipe';
import { consigneParTemps } from '../../../../shared/consignes';
import { Chaleurs } from '../../../../shared/statue';
import { Bouton } from '../../bouton/bouton';
import type { Vue } from '../orbite';
import type { Charge } from '../geste';
import type { NomDeGeste } from '../mouvements';
import type { Demonstration } from '../scene/scene';
import { SceneAchille } from '../scene/scene';

const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const VUES: Vue[] = ['conseillee', 'face', 'profil', 'dos', 'dessus'];
const TEMPS_LISIBLES = 5;
const FACTEUR_DU_RALENTI = 0.35;

@Component({
  selector: 'app-lecteur-achille',
  imports: [Bouton, NgIcon, SceneAchille, TranslatePipe],
  providers: [
    provideIcons({
      phosphorBezierCurve,
      phosphorCornersOut,
      phosphorGauge,
      phosphorPause,
      phosphorPlay,
    }),
  ],
  templateUrl: './lecteur.html',
  host: { class: 'block' },
})
export class LecteurAchille {
  readonly geste = input.required<NomDeGeste>();
  readonly charge = input.required<Charge>();
  readonly chaleurs = input<Chaleurs>({});
  readonly consignes = input<string[]>([]);
  readonly executionFr = input('');
  readonly agrandir = output<void>();
  readonly prete = output<void>();
  readonly indisponible = output<void>();
  readonly consigneEnCours = output<number | null>();

  protected readonly vues = VUES;
  protected readonly etape = linkedSignal({ source: this.geste, computation: () => 0 });
  protected readonly enMouvement = signal(!window.matchMedia?.(ANIMATIONS_REDUITES).matches);
  protected readonly ralenti = signal(false);
  protected readonly trajectoire = signal(false);
  protected readonly demonstration = signal<Demonstration | null>(null);
  protected readonly vue = linkedSignal<NomDeGeste, Vue>({
    source: this.geste,
    computation: () => 'conseillee',
  });
  protected readonly tournee = linkedSignal({ source: this.vue, computation: () => false });
  protected readonly temps = computed(() => {
    const etapes = this.demonstration()?.etapes ?? [];
    return etapes.length > 1 && etapes.length <= TEMPS_LISIBLES ? etapes : [];
  });
  protected readonly effort = computed(
    () => this.demonstration()?.etapes[this.etape()]?.effort ?? null,
  );
  protected readonly rangs = computed(() =>
    consigneParTemps(
      this.executionFr(),
      (this.demonstration()?.etapes ?? []).map(({ effort }) => effort),
    ),
  );
  protected readonly consigneDuTemps = computed(() => this.rangs()[this.etape()] ?? null);
  protected readonly commentee = computed(() =>
    this.demonstration() ? this.consigneDuTemps() !== null : this.consignes().length > 0,
  );
  protected readonly lenteur = computed(() => (this.ralenti() ? 1 / FACTEUR_DU_RALENTI : 1));
  private readonly scene = viewChild<SceneAchille>('scene');

  protected reprendreA(etape: number): void {
    this.scene()?.reprendreA(etape);
    this.suivre(etape);
    this.enMouvement.set(true);
  }

  protected suivre(etape: number): void {
    this.etape.set(etape);
    this.consigneEnCours.emit(this.consigneDuTemps());
  }

  protected regarder(vue: Vue): void {
    this.scene()?.regarderDepuis(vue);
    this.vue.set(vue);
    this.tournee.set(false);
  }
}
