import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ReseauService {
  readonly horsLigne = signal(false);
  private readonly auRetour = new Set<() => void>();

  constructor() {
    window.addEventListener('online', () => this.retrouve());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.prevenir();
    });
  }

  perdu(): void {
    this.horsLigne.set(true);
  }

  retrouve(): void {
    if (!this.horsLigne()) return;
    this.horsLigne.set(false);
    this.prevenir();
  }

  quandIlRevient(agir: () => void): void {
    this.auRetour.add(agir);
  }

  private prevenir(): void {
    this.auRetour.forEach((agir) => agir());
  }
}
