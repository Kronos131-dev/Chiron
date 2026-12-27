export interface Disque {
  poids: number;
  epaisseur: number;
  cote: number;
}

export const DISQUES: readonly Disque[] = [
  { poids: 25, epaisseur: 0.04, cote: 0.5 },
  { poids: 20, epaisseur: 0.034, cote: 0.5 },
  { poids: 15, epaisseur: 0.031, cote: 0.45 },
  { poids: 10, epaisseur: 0.028, cote: 0.374 },
  { poids: 5, epaisseur: 0.022, cote: 0.278 },
  { poids: 2.5, epaisseur: 0.018, cote: 0.24 },
  { poids: 1.25, epaisseur: 0.014, cote: 0.21 },
];

export const DISQUES_D_HALTERE: readonly Disque[] = [
  { poids: 10, epaisseur: 0.03, cote: 0.2576 },
  { poids: 5, epaisseur: 0.025, cote: 0.2128 },
  { poids: 2, epaisseur: 0.019, cote: 0.168 },
  { poids: 1, epaisseur: 0.016, cote: 0.14 },
  { poids: 0.5, epaisseur: 0.013, cote: 0.1176 },
  { poids: 0.25, epaisseur: 0.011, cote: 0.1008 },
];

export const BARRE_OLYMPIQUE = 20;
export const MANCHE_USUEL = 2;

export interface Support {
  vides: readonly number[];
  usuel: number;
  disques: readonly Disque[];
  cle: string;
}

const BARRE: Support = {
  vides: [20, 15, 10, 7.5],
  usuel: BARRE_OLYMPIQUE,
  disques: DISQUES,
  cle: 'execution.barre',
};
const HALTERE: Support = {
  vides: [2, 2.5, 1.5, 1],
  usuel: MANCHE_USUEL,
  disques: DISQUES_D_HALTERE,
  cle: 'execution.manche',
};
const SUPPORTS: Record<string, Support> = { BARRE, HALTERES: HALTERE };

const PAS_PAR_MATERIEL: Record<string, number> = { HALTERES: 2, KETTLEBELL: 4 };
const PAS_USUEL = 2.5;

const AU_POIDS_DU_CORPS = ['POIDS_DU_CORPS', 'BARRE_FIXE', 'ANNEAUX', 'SANGLES', 'SWISS_BALL'];
const POIDS_DE_DEPART: Record<string, number> = { BARRE: 20, HALTERES: 10, KETTLEBELL: 12 };
const POIDS_DE_DEPART_USUEL = 5;
export const REPS_DE_DEPART = 8;

export function auPoidsDuCorps(materiel: string | null): boolean {
  return AU_POIDS_DU_CORPS.includes(materiel ?? '');
}

export function poidsDeDepart(materiel: string | null): number {
  if (auPoidsDuCorps(materiel)) return 0;
  return POIDS_DE_DEPART[materiel ?? ''] ?? POIDS_DE_DEPART_USUEL;
}

export function pasDeCharge(materiel: string | null): number {
  return PAS_PAR_MATERIEL[materiel ?? ''] ?? PAS_USUEL;
}

export function supportDe(materiel: string | null): Support | null {
  return SUPPORTS[materiel ?? ''] ?? null;
}

export function disquesParCote(
  charge: number | null,
  aVide: number,
  jeu: readonly Disque[] = DISQUES,
): Disque[] {
  let reste = ((charge ?? 0) - aVide) / 2;
  const disques: Disque[] = [];
  for (const disque of jeu) {
    while (reste >= disque.poids) {
      disques.push(disque);
      reste -= disque.poids;
    }
  }
  return disques;
}
