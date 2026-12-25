import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { estUnePanneDeReseau } from './panne-reseau';

describe('estUnePanneDeReseau', () => {
  it.each([0, 502, 504])('reconnaît un serveur injoignable (%i)', (status) => {
    expect(estUnePanneDeReseau(new HttpErrorResponse({ status }))).toBe(true);
  });

  it.each([400, 403, 500, 503])('laisse passer une réponse de Chiron (%i)', (status) => {
    expect(estUnePanneDeReseau(new HttpErrorResponse({ status }))).toBe(false);
  });
});
