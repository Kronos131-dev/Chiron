import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RepasDecrit, RepasNote } from '../shared/nutrition';
import { ChironApi } from './chiron-api';
import { EnvoiRepasService } from './envoi-repas.service';

const REPAS = { cle: 'c1', photos: ['data:1'] } as RepasDecrit;
const NOTE = { lignes: [] } as unknown as RepasNote;
const panne = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('EnvoiRepasService', () => {
  const api = { noterRepas: vi.fn(), repasDejaNote: vi.fn() };
  const recu = vi.fn();
  const rate = vi.fn();
  const noter = () =>
    TestBed.inject(EnvoiRepasService).noter(REPAS).subscribe({ next: recu, error: rate });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    api.noterRepas.mockReset().mockReturnValue(of(NOTE));
    api.repasDejaNote.mockReset().mockReturnValue(of(null));
    TestBed.configureTestingModule({ providers: [{ provide: ChironApi, useValue: api }] });
  });

  afterEach(() => vi.useRealTimers());

  it('retrouve le repas noté pendant la coupure sans renvoyer la photo', async () => {
    api.noterRepas.mockReturnValueOnce(panne(0));
    api.repasDejaNote.mockReturnValue(of(NOTE));
    noter();
    await vi.advanceTimersByTimeAsync(3000);

    expect(recu).toHaveBeenCalledExactlyOnceWith(NOTE);
    expect(api.noterRepas).toHaveBeenCalledOnce();
  });

  it('renvoie la même demande, sous la même clé, quand le serveur ne l’a pas eue', async () => {
    api.noterRepas.mockReturnValueOnce(panne(0));
    noter();
    await vi.advanceTimersByTimeAsync(3000);

    expect(recu).toHaveBeenCalledExactlyOnceWith(NOTE);
    expect(api.noterRepas.mock.calls).toEqual([[REPAS], [REPAS]]);
  });

  it('annonce l’échec après trois reprises', async () => {
    api.noterRepas.mockReturnValue(panne(0));
    noter();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(rate).toHaveBeenCalledOnce();
    expect(api.noterRepas).toHaveBeenCalledTimes(4);
  });

  it('ne réessaie pas un refus du serveur', () => {
    api.noterRepas.mockReturnValue(panne(503));
    noter();

    expect(rate).toHaveBeenCalledOnce();
    expect(api.repasDejaNote).not.toHaveBeenCalled();
  });
});
