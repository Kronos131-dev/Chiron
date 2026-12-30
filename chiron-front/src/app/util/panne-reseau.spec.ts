import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { estHorsLigne, estUnePanneDeReseau } from './panne-reseau';

describe('estHorsLigne', () => {
  it.each([
    [0, true],
    [504, true],
    [502, false],
    [503, false],
  ])('sépare le réseau coupé du serveur en panne (%i)', (statut, attendu) => {
    expect(estHorsLigne(statut)).toBe(attendu);
  });
});

describe('estUnePanneDeReseau', () => {
  it.each([0, 502, 504])('reconnaît un serveur injoignable (%i)', (status) => {
    expect(estUnePanneDeReseau(new HttpErrorResponse({ status }))).toBe(true);
  });

  it.each([400, 403, 500, 503])('laisse passer une réponse de Chiron (%i)', (status) => {
    expect(estUnePanneDeReseau(new HttpErrorResponse({ status }))).toBe(false);
  });
});
