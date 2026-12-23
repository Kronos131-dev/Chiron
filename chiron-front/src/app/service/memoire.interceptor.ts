import {
  HttpContext,
  HttpContextToken,
  HttpEvent,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, concat, defer, from, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { estUnePanneDeReseau } from '../util/panne-reseau';
import { AuthService } from './auth.service';
import { MemoireReponses, ReponseGardee } from './memoire-reponses';
import { ReseauService } from './reseau.service';

const MEMOIRE_DABORD = new HttpContextToken(() => false);

// WHY: deux réponses arrivent, celle du téléphone puis celle du serveur. Ne le demander que pour un
// écran qui affiche : un écran qui modifie repartirait d'une donnée périmée.
export function deMemoireDabord(): { context: HttpContext } {
  return { context: new HttpContext().set(MEMOIRE_DABORD, true) };
}

let derniereEcriture = 0;

function reponse(gardee: ReponseGardee): HttpResponse<unknown> {
  return new HttpResponse({ body: gardee.corps, status: 200 });
}

export const memoireInterceptor: HttpInterceptorFn = (requete, suite) => {
  const jamaisGardee =
    !requete.url.includes(environment.apiUrl) ||
    requete.url.includes('/auth/') ||
    requete.url.includes('/mcp/');
  if (jamaisGardee) return suite(requete);

  const reseau = inject(ReseauService);
  const lue = suite(requete).pipe(
    tap((evenement) => {
      if (evenement instanceof HttpResponse) reseau.retrouve();
    }),
  );
  if (requete.method !== 'GET') {
    return lue.pipe(
      tap((evenement) => {
        if (evenement instanceof HttpResponse) derniereEcriture = Date.now();
      }),
    );
  }
  if (requete.responseType !== 'json') return lue;

  const memoire = inject(MemoireReponses);
  const cle = `${inject(AuthService).getUsername()} ${requete.urlWithParams}`;
  return from(memoire.lire(cle)).pipe(
    switchMap((gardee) => {
      const depart = Date.now();
      const montree =
        gardee && requete.context.get(MEMOIRE_DABORD) && gardee.quand > derniereEcriture;
      const fraiche: Observable<HttpEvent<unknown>> = defer(() => lue).pipe(
        switchMap((evenement) => {
          if (!(evenement instanceof HttpResponse)) return of(evenement);
          const identique =
            montree && JSON.stringify(evenement.body) === JSON.stringify(gardee.corps);
          void memoire.garder(cle, evenement.body, depart);
          return identique ? [] : of(evenement);
        }),
        catchError((erreur: unknown) => {
          if (!gardee || !estUnePanneDeReseau(erreur)) return throwError(() => erreur);
          reseau.perdu();
          return montree ? [] : of(reponse(gardee));
        }),
      );
      return montree ? concat(of(reponse(gardee)), fraiche) : fraiche;
    }),
  );
};
