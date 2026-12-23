import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  input,
  linkedSignal,
} from '@angular/core';
import { mondeDuNiveau } from '../../../../shared/mondes';
import { eclairerLeMetal } from '../../../../util/lumiere-sur-metal';
import { Avatar } from '../../avatar/avatar';

const PASSES = ['base', 'gauche', 'droite'] as const;

@Component({
  selector: 'app-portail',
  imports: [Avatar],
  templateUrl: './portail.html',
  styleUrl: './portail.css',
  host: {
    '[style.--module]': 'monde().module',
    '[style.--fronton]': 'monde().fronton',
    '[style.--socle]': 'monde().socle',
    '[style.--centre]': 'monde().centre',
    '[style.--retrait]': 'monde().retrait',
    '[style.--force]': 'monde().force',
    '[style.--remontee]': 'monde().remontee',
  },
})
export class Portail {
  readonly niveau = input.required<number>();
  readonly image = input<string | null>(null);
  readonly nom = input('');
  readonly forge = input(false);

  protected readonly passes = PASSES;
  protected readonly monde = computed(() => mondeDuNiveau(this.niveau()));
  protected readonly dossier = computed(() => this.monde().dossier);
  protected readonly pret = linkedSignal({ source: this.dossier, computation: () => false });

  constructor(hote: ElementRef<HTMLElement>, destruction: DestroyRef) {
    afterNextRender(() => destruction.onDestroy(eclairerLeMetal(hote.nativeElement)));
  }

  protected taille(passe: (typeof PASSES)[number]): string {
    return passe === 'base' ? '' : `-${passe}`;
  }
}
