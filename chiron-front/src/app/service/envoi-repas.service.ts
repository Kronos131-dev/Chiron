import { Injectable } from '@angular/core';
import { Observable, catchError, defer, of, retry, switchMap, throwError, timer } from 'rxjs';
import { RepasDecrit, RepasNote } from '../shared/nutrition';
import { estUnePanneDeReseau } from '../util/panne-reseau';
import { ChironApi } from './chiron-api';

const REPRISE_MS = 3000;
const REPRISES_DE_PLUS = 2;

@Injectable({ providedIn: 'root' })
export class EnvoiRepasService {
  constructor(private api: ChironApi) {}

  noter(repas: RepasDecrit): Observable<RepasNote> {
    return this.api
      .noterRepas(repas)
      .pipe(
        catchError((erreur: unknown) =>
          estUnePanneDeReseau(erreur) ? this.rattraper(repas) : throwError(() => erreur),
        ),
      );
  }

  // WHY: une coupure ne dit pas si le serveur a reçu la photo. S'il l'avait, il finit l'analyse et note
  // le repas sans que le téléphone le sache : on le lui demande avant de renvoyer la même demande.
  private rattraper(repas: RepasDecrit): Observable<RepasNote> {
    return timer(REPRISE_MS).pipe(
      switchMap(() => defer(() => this.api.repasDejaNote(repas.cle))),
      switchMap((note) => (note ? of(note) : this.api.noterRepas(repas))),
      retry({
        count: REPRISES_DE_PLUS,
        delay: (erreur: unknown) =>
          estUnePanneDeReseau(erreur) ? of(null) : throwError(() => erreur),
      }),
    );
  }
}
