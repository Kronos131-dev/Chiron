import { Injectable } from '@angular/core';
import { ChironCoquille, estNatif } from './plateforme';

export type RaisonDArret = 'crash' | 'natif' | 'memoire' | 'blocage' | 'page';

export interface Arret {
  raison: RaisonDArret;
  moment: number;
  detail: string;
}

@Injectable({ providedIn: 'root' })
export class ArretsService {
  async dernier(): Promise<Arret | null> {
    if (!estNatif()) return null;
    const { raison, moment, detail } = await ChironCoquille.dernierArret().catch(
      (): Partial<Arret> => ({}),
    );
    return raison && moment ? { raison, moment, detail: detail ?? '' } : null;
  }

  oublier(): void {
    if (estNatif()) ChironCoquille.oublierLArret().catch(() => {});
  }
}
