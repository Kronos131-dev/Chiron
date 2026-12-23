import { Component, computed, effect, input, signal } from '@angular/core';

@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.html',
  host: {
    class:
      'grid aspect-square shrink-0 place-items-center overflow-hidden rounded-full bg-surface-haute ring-1 ring-white/12',
  },
})
export class Avatar {
  readonly image = input<string | null>(null);
  readonly nom = input('');

  protected readonly echec = signal(false);
  protected readonly initiale = computed(() => this.nom().trim().charAt(0).toUpperCase());

  constructor() {
    effect(() => {
      this.image();
      this.echec.set(false);
    });
  }
}
