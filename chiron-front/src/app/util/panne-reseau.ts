import { HttpErrorResponse } from '@angular/common/http';

const SANS_REPONSE = 0;
const PASSERELLE_MUETTE = 504;

// WHY: le service worker d'Angular répond 504 à la place du réseau quand il n'y en a pas. Dans
// l'application Android, sans service worker, la même panne arrive avec un statut 0.
export function estUnePanneDeReseau(erreur: unknown): boolean {
  return (
    erreur instanceof HttpErrorResponse && [SANS_REPONSE, PASSERELLE_MUETTE].includes(erreur.status)
  );
}
