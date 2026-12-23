type Etape = readonly [chaleur: number, rouge: number, vert: number, bleu: number];

export const NIVEAUX_DE_CHALEUR = 256;

const COULEURS_DU_METAL: readonly Etape[] = [
  [0, 0, 0, 0],
  [0.1, 14, 2, 1],
  [0.25, 64, 7, 3],
  [0.42, 142, 22, 5],
  [0.58, 218, 62, 10],
  [0.74, 255, 116, 28],
  [0.88, 255, 178, 82],
  [1, 255, 230, 176],
];

export function couleurDuMetal(chaleur: number): number[] {
  const suivante = Math.max(
    1,
    COULEURS_DU_METAL.findIndex(([seuil]) => seuil >= chaleur),
  );
  const [debut, ...froide] = COULEURS_DU_METAL[suivante - 1];
  const [fin, ...chaude] = COULEURS_DU_METAL[suivante];
  const part = (chaleur - debut) / (fin - debut);
  return froide.map((canal, rang) => Math.round(canal + (chaude[rang] - canal) * part));
}

export function paletteDuMetal(): Uint8Array {
  return Uint8Array.from(
    Array.from({ length: NIVEAUX_DE_CHALEUR }, (_, niveau) => [
      ...couleurDuMetal(niveau / (NIVEAUX_DE_CHALEUR - 1)),
      255,
    ]).flat(),
  );
}
