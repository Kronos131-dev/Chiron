import { Injectable, signal } from '@angular/core';
import { STATUES, Statue } from '../shared/statue';

const CLE = 'chiron.statue';
const PAR_DEFAUT: Statue = 'achille';

// WHY: la statue s'affiche avant que le serveur n'ait répondu, y compris sur l'écran de connexion. Le
// téléphone garde donc la dernière montrée, sinon Achille apparaîtrait un instant avant Atalante.
@Injectable({ providedIn: 'root' })
export class StatueAffichee {
  private readonly choisie = signal<Statue>(this.relire());
  readonly statue = this.choisie.asReadonly();

  montrer(statue: Statue): void {
    this.choisie.set(statue);
    try {
      localStorage.setItem(CLE, statue);
    } catch {
      return;
    }
  }

  private relire(): Statue {
    try {
      const gardee = localStorage.getItem(CLE);
      return STATUES.find((statue) => statue === gardee) ?? PAR_DEFAUT;
    } catch {
      return PAR_DEFAUT;
    }
  }
}
