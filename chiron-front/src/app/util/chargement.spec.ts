import { signal } from '@angular/core';
import { Subject, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { Chargement, EN_ATTENTE, suivre } from './chargement';

describe('suivre', () => {
  it('passe de l attente à la valeur', () => {
    const cible = signal<Chargement<number>>(EN_ATTENTE);
    const source = new Subject<number>();

    suivre(source, cible);
    expect(cible()).toEqual({ etat: 'attente' });

    source.next(7);
    expect(cible()).toEqual({ etat: 'pret', valeur: 7 });
  });

  it('signale l échec d un premier chargement', () => {
    const cible = signal<Chargement<number>>(EN_ATTENTE);

    suivre(
      throwError(() => new Error('503')),
      cible,
    );

    expect(cible()).toEqual({ etat: 'echec' });
  });

  it('garde la dernière valeur connue quand une actualisation échoue', () => {
    const cible = signal<Chargement<number>>(EN_ATTENTE);
    suivre(of(7), cible);

    suivre(
      throwError(() => new Error('503')),
      cible,
    );

    expect(cible()).toEqual({ etat: 'pret', valeur: 7 });
  });
});
