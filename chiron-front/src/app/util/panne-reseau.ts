import { HttpErrorResponse } from '@angular/common/http';

const SANS_REPONSE = 0;
const SERVEUR_QUI_REDEMARRE = 502;
const PASSERELLE_MUETTE = 504;

// WHY: le service worker d'Angular répond 504 à la place du réseau quand il n'y en a pas. Dans
// l'application Android, sans service worker, la même panne arrive avec un statut 0. Pendant une
// mise en ligne, le relais placé devant Chiron répond 502 tant que le serveur n'a pas redémarré ;
// Chiron lui-même ne répond jamais 502. Un 503 vient en revanche de lui, quand l'IA est absente.
export function estHorsLigne(statut: number): boolean {
  return statut === SANS_REPONSE || statut === PASSERELLE_MUETTE;
}

export function cleDePanneIa(statut: number): string {
  if (estHorsLigne(statut)) return 'session.coachOffline';
  if (statut === 503) return 'session.coachUnavailable';
  if (statut === 401 || statut === 403) return 'session.coachExpired';
  if (statut === 429) return 'chat.quota';
  return 'session.coachError';
}

export function estUnePanneDeReseau(erreur: unknown): boolean {
  return (
    erreur instanceof HttpErrorResponse &&
    (estHorsLigne(erreur.status) || erreur.status === SERVEUR_QUI_REDEMARRE)
  );
}
