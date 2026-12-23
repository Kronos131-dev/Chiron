import { Injectable } from '@angular/core';

const CLE = 'chiron_rang_vu';

@Injectable({ providedIn: 'root' })
export class RangVuService {
  vientDeMonter(nom: string, niveau: number): boolean {
    const cle = `${CLE}:${nom}`;
    const dejaVu = Number(this.lire(cle));
    if (dejaVu !== niveau) this.ecrire(cle, String(niveau));
    return dejaVu > 0 && niveau > dejaVu;
  }

  private lire(cle: string): string | null {
    try {
      return localStorage.getItem(cle);
    } catch {
      return null;
    }
  }

  private ecrire(cle: string, valeur: string): void {
    try {
      localStorage.setItem(cle, valeur);
    } catch {
      return;
    }
  }
}
