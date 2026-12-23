export function lireNombre(texte: string): number | null | undefined {
  const propre = texte.trim().replace(',', '.');
  if (!propre) return null;
  const nombre = Number(propre);
  return Number.isFinite(nombre) ? Math.round(nombre * 100) / 100 : undefined;
}

export function nombreLisible(valeur: number, langue: string, decimales = 0): string {
  return valeur.toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB', {
    maximumFractionDigits: decimales,
  });
}
