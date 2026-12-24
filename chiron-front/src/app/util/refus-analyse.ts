import { HttpErrorResponse } from '@angular/common/http';

const TROP_DE_DEMANDES = 429;
const REPAS_CHANGE = 409;

export function raisonDuRefus(erreur: unknown): string {
  const statut = erreur instanceof HttpErrorResponse ? erreur.status : 0;
  if (statut === TROP_DE_DEMANDES) return 'chat.quota';
  return statut === REPAS_CHANGE ? 'oracle.change' : 'nutrition.analyseImpossible';
}
