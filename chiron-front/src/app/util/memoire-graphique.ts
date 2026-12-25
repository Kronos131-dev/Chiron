type Liberation = () => void;

const liberations = new Set<Liberation>();

export function quandLaMemoirePresse(liberation: Liberation): void {
  liberations.add(liberation);
}

// WHY: le moteur vocal du téléphone démarre dans la même mémoire que la 3D. Quand les deux débordent,
// Android tue la page en pleine séance. On rend donc celle de la 3D avant d'ouvrir le micro.
export function libererLaMemoireGraphique(): void {
  for (const liberation of liberations) liberation();
}
