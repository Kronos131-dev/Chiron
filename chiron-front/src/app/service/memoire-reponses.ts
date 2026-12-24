import { Injectable } from '@angular/core';

const BASE = 'chiron-memoire';
const TABLE = 'reponses';
const JOURS_GARDES = 30;
const JOUR_MS = 86_400_000;

export interface ReponseGardee {
  corps: unknown;
  quand: number;
}

function attendre<T>(demande: IDBRequest<T>): Promise<T> {
  return new Promise((reussir, echouer) => {
    demande.onsuccess = () => reussir(demande.result);
    demande.onerror = () => echouer(demande.error);
  });
}

async function ouvrirLaBase(): Promise<IDBDatabase> {
  const demande = indexedDB.open(BASE, 1);
  demande.onupgradeneeded = () => {
    demande.result.createObjectStore(TABLE).createIndex('quand', 'quand');
  };
  return attendre(demande);
}

// WHY: la mémoire rend l'app instantanée, elle n'est jamais nécessaire. Navigation privée, disque
// plein ou base verrouillée : chaque accès raté se lit comme « rien en mémoire ».
@Injectable({ providedIn: 'root' })
export class MemoireReponses {
  private readonly base =
    typeof indexedDB === 'undefined' ? null : ouvrirLaBase().catch(() => null);

  constructor() {
    void this.oublierLesVieilles();
  }

  async lire(cle: string): Promise<ReponseGardee | null> {
    return (await this.dans('readonly', (table) => table.get(cle))) ?? null;
  }

  // WHY: l'instant est celui de la demande. Une écriture partie pendant la lecture rend la réponse
  // périmée avant même son arrivée.
  async garder(cle: string, corps: unknown, quand: number): Promise<void> {
    await this.dans('readwrite', (table) => table.put({ corps, quand }, cle));
  }

  async vider(): Promise<void> {
    await this.dans('readwrite', (table) => table.clear());
  }

  private async oublierLesVieilles(): Promise<void> {
    const limite = plageAvant(Date.now() - JOURS_GARDES * JOUR_MS);
    if (!limite) return;
    const cles = await this.dans('readonly', (table) => table.index('quand').getAllKeys(limite));
    for (const cle of cles ?? []) {
      await this.dans('readwrite', (table) => table.delete(cle));
    }
  }

  private async dans<T>(
    mode: IDBTransactionMode,
    agir: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | null> {
    try {
      const base = await this.base;
      if (!base) return null;
      return await attendre(agir(base.transaction(TABLE, mode).objectStore(TABLE)));
    } catch {
      return null;
    }
  }
}

function plageAvant(instant: number): IDBKeyRange | null {
  return typeof IDBKeyRange === 'undefined' ? null : IDBKeyRange.upperBound(instant);
}
