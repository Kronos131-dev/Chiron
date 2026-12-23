import { Injectable } from '@angular/core';
import { Observable, from, switchMap, tap } from 'rxjs';
import { ChironApi } from './chiron-api';
import { estNatif, ouvrirALExterieur } from './plateforme';

export type IntentionGoogle = 'connexion' | 'liaison';

export interface DemandeGoogle {
  verificateur: string;
  intention: IntentionGoogle;
  retour: string;
}

const CLE = 'chiron_google';
const OCTETS = 32;

function enBase64Url(octets: Uint8Array): string {
  return btoa(String.fromCharCode(...octets))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function empreinte(verificateur: string): Promise<string> {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificateur));
  return enBase64Url(new Uint8Array(octets));
}

@Injectable({ providedIn: 'root' })
export class ConnexionGoogleService {
  constructor(private chironApi: ChironApi) {}

  partir(intention: IntentionGoogle, retour: string): Observable<unknown> {
    const verificateur = enBase64Url(crypto.getRandomValues(new Uint8Array(OCTETS)));
    return from(empreinte(verificateur)).pipe(
      switchMap((defi) => this.chironApi.partirVersGoogle({ defi, natif: estNatif() })),
      tap(({ adresse }) => {
        const demande: DemandeGoogle = { verificateur, intention, retour };
        // WHY: Android peut tuer l'application pendant que Google est à l'écran. sessionStorage
        // disparaîtrait avec elle, et le retour serait refusé.
        localStorage.setItem(CLE, JSON.stringify(demande));
        ouvrirALExterieur(adresse);
      }),
    );
  }

  demande(): DemandeGoogle | null {
    try {
      return JSON.parse(localStorage.getItem(CLE) ?? 'null');
    } catch {
      return null;
    }
  }

  oublier(): void {
    localStorage.removeItem(CLE);
  }
}
