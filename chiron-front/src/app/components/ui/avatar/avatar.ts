import { Component, computed, effect, input, signal } from '@angular/core';
import { niveauValide } from '../../../shared/mondes';

@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.html',
  host: {
    class:
      'grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-surface-haute ring-1 ring-white/12',
    '[class]': 'anneau()',
  },
})
export class Avatar {
  readonly image = input<string | null>(null);
  readonly nom = input('');
  readonly rang = input(0);

  protected readonly echec = signal(false);
  protected readonly anneau = computed(() =>
    this.rang() > 0
      ? `tier-${niveauValide(this.rang())} bg-(image:--tier-metal) p-[0.1875rem] ring-black/40!`
      : '',
  );
  protected readonly initiale = computed(() => this.nom().trim().charAt(0).toUpperCase());

  constructor() {
    effect(() => {
      this.image();
      this.echec.set(false);
    });
  }
}
