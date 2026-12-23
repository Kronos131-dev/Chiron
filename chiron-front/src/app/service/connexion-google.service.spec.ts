import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from './chiron-api';
import { ConnexionGoogleService } from './connexion-google.service';

describe('ConnexionGoogleService', () => {
  const chironApi = { partirVersGoogle: vi.fn() };
  let service: ConnexionGoogleService;

  beforeEach(() => {
    localStorage.clear();
    chironApi.partirVersGoogle.mockReset().mockReturnValue(of({ adresse: '#google' }));
    TestBed.configureTestingModule({ providers: [{ provide: ChironApi, useValue: chironApi }] });
    service = TestBed.inject(ConnexionGoogleService);
  });

  it('garde le vérificateur sur l appareil et n envoie que son empreinte', async () => {
    await firstValueFrom(service.partir('connexion', '/journal'));

    const demande = service.demande()!;
    const { defi } = chironApi.partirVersGoogle.mock.calls[0][0];
    const attendu = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(demande.verificateur),
    );
    expect(demande.retour).toBe('/journal');
    expect(demande.verificateur).toHaveLength(43);
    const enOctets = atob(defi.replace(/-/g, '+').replace(/_/g, '/'));
    expect(Array.from(enOctets, (lettre) => lettre.charCodeAt(0))).toEqual([
      ...new Uint8Array(attendu),
    ]);
    expect(window.location.hash).toBe('#google');
  });

  it('ignore une demande illisible', () => {
    localStorage.setItem('chiron_google', '{');

    expect(service.demande()).toBeNull();
  });
});
