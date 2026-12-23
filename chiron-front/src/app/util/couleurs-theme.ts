export function couleurDuTheme(jeton: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${jeton}`).trim();
}
