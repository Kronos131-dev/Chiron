import { WritableSignal, untracked } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

export type Chargement<T> = { etat: 'attente' } | { etat: 'echec' } | { etat: 'pret'; valeur: T };

export const EN_ATTENTE = { etat: 'attente' } as const;

export function suivre<T>(
  source: Observable<T>,
  cible: WritableSignal<Chargement<T>>,
): Subscription {
  return source.subscribe({
    next: (valeur) => cible.set({ etat: 'pret', valeur }),
    error: () => {
      if (untracked(cible).etat !== 'pret') cible.set({ etat: 'echec' });
    },
  });
}
