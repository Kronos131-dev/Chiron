// WHY: une base du navigateur n'est jamais garantie. Navigation privée, disque plein ou base
// verrouillée : chaque accès raté rend null, et l'appelant fait comme si rien n'était gardé.
export class TableLocale {
  private readonly ouverte: Promise<IDBDatabase | null>;

  constructor(
    base: string,
    private readonly nom: string,
    preparer: (table: IDBObjectStore) => void = () => undefined,
  ) {
    this.ouverte =
      typeof indexedDB === 'undefined'
        ? Promise.resolve(null)
        : ouvrir(base, nom, preparer).catch(() => null);
  }

  async dans<T>(
    mode: IDBTransactionMode,
    agir: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | null> {
    try {
      const base = await this.ouverte;
      if (!base) return null;
      return await attendre(agir(base.transaction(this.nom, mode).objectStore(this.nom)));
    } catch {
      return null;
    }
  }
}

function attendre<T>(demande: IDBRequest<T>): Promise<T> {
  return new Promise((reussir, echouer) => {
    demande.onsuccess = () => reussir(demande.result);
    demande.onerror = () => echouer(demande.error);
  });
}

async function ouvrir(
  base: string,
  nom: string,
  preparer: (table: IDBObjectStore) => void,
): Promise<IDBDatabase> {
  const demande = indexedDB.open(base, 1);
  demande.onupgradeneeded = () => preparer(demande.result.createObjectStore(nom));
  return attendre(demande);
}
