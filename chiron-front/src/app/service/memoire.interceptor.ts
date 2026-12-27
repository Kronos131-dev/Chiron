import {
  HttpContext,
  HttpContextToken,
  HttpEvent,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import {
  Observable,
  TimeoutError,
  catchError,
  concat,
  defer,
  filter,
  from,
  of,
  switchMap,
  tap,
  throwError,
  timeout,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { estUnePanneDeReseau } from '../util/panne-reseau';
import { AuthService } from './auth.service';
import { MemoireReponses, ReponseGardee } from './memoire-reponses';
import { ReseauService } from './reseau.service';

const PATIENCE_MS = 4000;
const TOUCHE_LES_SEANCES =
  /\/(programmes|courses)(\/|\?|$)|\/salles\/(seances\/|\d+\/anciennes-seances)|\/journal\/series\/|\/videos\/[^/]+$/;
const MEMOIRE_DABORD = new HttpContextToken(() => false);
const MEMOIRE_SI_CA_TRAINE = new HttpContextToken(() => false);
const SANS_MEMOIRE = new HttpContextToken(() => false);

// WHY: deux réponses arrivent, celle du téléphone puis celle du serveur. Ne le demander que pour un
// écran qui affiche : un écran qui modifie repartirait d'une donnée périmée.
export function deMemoireDabord({ sansTrainer = false } = {}): { context: HttpContext } {
  const contexte = new HttpContext().set(MEMOIRE_DABORD, true);
  return { context: contexte.set(MEMOIRE_SI_CA_TRAINE, sansTrainer) };
}

// WHY: au fond d'une salle le réseau ne tombe pas, il traîne, et rien n'échoue avant une minute. Ne
// le demander que pour une lecture qui ne sera pas réécrite ensuite : la copie peut être ancienne.
export function memoireSiCaTraine(): { context: HttpContext } {
  return { context: new HttpContext().set(MEMOIRE_SI_CA_TRAINE, true) };
}

// WHY: sur une écriture, dit qu'elle ne change rien de ce que l'application affiche. Les morceaux
// d'une vidéo partent pendant toute la séance : sans cela, chacun périmerait la copie de tous les
// écrans.
export function sansMemoire(): { context: HttpContext } {
  return { context: new HttpContext().set(SANS_MEMOIRE, true) };
}

export function cleDeMemoire(athlete: string | null, adresse: string): string {
  return `${athlete} ${adresse}`;
}

let derniereEcriture = 0;

function estUneReponse(evenement: HttpEvent<unknown>): boolean {
  return evenement instanceof HttpResponse;
}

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
  const memoire = inject(MemoireReponses);
  if (requete.method !== 'GET') {
    return lue.pipe(
      tap((evenement) => {
        const sansEffet = requete.context.get(SANS_MEMOIRE);
        if (!(evenement instanceof HttpResponse) || sansEffet) return;
        derniereEcriture = Date.now();
        if (TOUCHE_LES_SEANCES.test(requete.url)) memoire.lesSeancesOntChange();
      }),
    );
  }
  if (requete.responseType !== 'json' || requete.context.get(SANS_MEMOIRE)) return lue;

  const cle = cleDeMemoire(inject(AuthService).getUsername(), requete.urlWithParams);
  return from(memoire.lire(cle)).pipe(
    switchMap((gardee) => {
      const depart = Date.now();
      const montree =
        gardee && requete.context.get(MEMOIRE_DABORD) && gardee.quand > derniereEcriture;
      const pressee = gardee && requete.context.get(MEMOIRE_SI_CA_TRAINE);
      const source = pressee
        ? lue.pipe(filter(estUneReponse), timeout({ first: PATIENCE_MS }))
        : lue;
      const fraiche: Observable<HttpEvent<unknown>> = defer(() => source).pipe(
        switchMap((evenement) => {
          if (!(evenement instanceof HttpResponse)) return of(evenement);
          const identique =
            montree && JSON.stringify(evenement.body) === JSON.stringify(gardee.corps);
          void memoire.garder(cle, evenement.body, depart);
          return identique ? [] : of(evenement);
        }),
        catchError((erreur: unknown) => {
          const muet = estUnePanneDeReseau(erreur) || erreur instanceof TimeoutError;
          if (!gardee || !muet) return throwError(() => erreur);
          reseau.perdu();
          return montree ? [] : of(reponse(gardee));
        }),
      );
      return montree ? concat(of(reponse(gardee)), fraiche) : fraiche;
    }),
  );
};
