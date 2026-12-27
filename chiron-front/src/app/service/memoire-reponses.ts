import { Injectable, signal } from '@angular/core';
import { TableLocale } from '../util/table-locale';

const BASE = 'chiron-memoire';
const TABLE = 'reponses';
const CLE_DU_CHANGEMENT = 'chiron.seancesChangeesLe';
const JOURS_GARDES = 30;
const JOUR_MS = 86_400_000;

export interface ReponseGardee {
  corps: unknown;
  quand: number;
}

@Injectable({ providedIn: 'root' })
export class MemoireReponses {
  private readonly table = new TableLocale(BASE, TABLE, (table) =>
    table.createIndex('quand', 'quand'),
  );

  // WHY: une séance corrigée puis l'app fermée : la copie gardée est l'ancienne. L'instant survit à
  // la fermeture pour que la réserve se refasse à l'ouverture suivante.
  readonly seancesChangeesLe = signal(Number(localStorage.getItem(CLE_DU_CHANGEMENT)) || 0);

  constructor() {
    void this.oublierLesVieilles();
  }

  async lire(cle: string): Promise<ReponseGardee | null> {
    return (await this.table.dans('readonly', (table) => table.get(cle))) ?? null;
  }

  // WHY: l'instant est celui de la demande. Une écriture partie pendant la lecture rend la réponse
  // périmée avant même son arrivée.
  async garder(cle: string, corps: unknown, quand: number): Promise<void> {
    await this.table.dans('readwrite', (table) => table.put({ corps, quand }, cle));
  }

  async garderTout(corpsParCle: ReadonlyMap<string, unknown>, quand: number): Promise<boolean> {
    const derniere = await this.table.dans('readwrite', (table) => {
      const demandes = [...corpsParCle].map(([cle, corps]) => table.put({ corps, quand }, cle));
      return demandes.at(-1)!;
    });
    return derniere !== null;
  }

  lesSeancesOntChange(): void {
    const maintenant = Date.now();
    localStorage.setItem(CLE_DU_CHANGEMENT, String(maintenant));
    this.seancesChangeesLe.set(maintenant);
  }

  async vider(): Promise<void> {
    await this.table.dans('readwrite', (table) => table.clear());
  }

  private async oublierLesVieilles(): Promise<void> {
    const limite = plageAvant(Date.now() - JOURS_GARDES * JOUR_MS);
    if (!limite) return;
    const cles = await this.table.dans('readonly', (table) =>
      table.index('quand').getAllKeys(limite),
    );
    for (const cle of cles ?? []) {
      await this.table.dans('readwrite', (table) => table.delete(cle));
    }
  }
}

function plageAvant(instant: number): IDBKeyRange | null {
  return typeof IDBKeyRange === 'undefined' ? null : IDBKeyRange.upperBound(instant);
}
