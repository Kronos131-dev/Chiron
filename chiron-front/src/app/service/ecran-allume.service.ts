import { Injectable, signal } from '@angular/core';

const CLE = 'chiron.ecranAllume';

@Injectable({ providedIn: 'root' })
export class EcranAllumeService {
  readonly voulu = signal(this.lire());

  private verrou: WakeLockSentinel | null = null;
  private demandeurs = 0;

  constructor() {
    // WHY: le système relâche le verrou dès que la page passe à l'arrière-plan et ne le rend jamais.
    document.addEventListener('visibilitychange', () => this.accorder());
  }

  regler(voulu: boolean): void {
    this.voulu.set(voulu);
    try {
      localStorage.setItem(CLE, String(voulu));
    } catch {
      this.voulu.set(voulu);
    }
    this.accorder();
  }

  tenir(): () => void {
    this.demandeurs++;
    this.accorder();
    let tenu = true;
    return () => {
      if (!tenu) return;
      tenu = false;
      this.demandeurs--;
      this.accorder();
    };
  }

  private accorder(): void {
    const utile = this.demandeurs > 0 && this.voulu() && document.visibilityState === 'visible';
    if (!utile) {
      this.verrou?.release().catch(() => undefined);
      this.verrou = null;
      return;
    }
    if (this.verrou && !this.verrou.released) return;
    navigator.wakeLock
      ?.request('screen')
      .then((verrou) => {
        this.verrou?.release().catch(() => undefined);
        this.verrou = verrou;
        if (!this.demandeurs) this.accorder();
      })
      .catch(() => undefined);
  }

  private lire(): boolean {
    try {
      return localStorage.getItem(CLE) !== 'false';
    } catch {
      return true;
    }
  }
}
