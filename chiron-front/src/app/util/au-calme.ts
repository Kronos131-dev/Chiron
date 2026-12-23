const PATIENCE_MS = 1500;
const DELAI_MS = 3000;

// WHY: requestIdleCallback manque encore à Safari. La fonction rendue annule ce qui n'a pas commencé :
// un écran quitté n'a plus rien à préparer.
export function auCalme(agir: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const demande = requestIdleCallback(agir, { timeout: DELAI_MS });
    return () => cancelIdleCallback(demande);
  }
  const minuterie = setTimeout(agir, PATIENCE_MS);
  return () => clearTimeout(minuterie);
}
