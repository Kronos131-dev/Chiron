const PHRASE = /(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u;

export function lignes(texte: string): string[] {
  return texte.split('\n').flatMap((ligne) => ligne.trim() || []);
}

export function etapesDeLExecution(texte: string): string[] {
  const separees = lignes(texte);
  return separees.length > 1 ? separees : texte.trim().split(PHRASE).filter(Boolean);
}
