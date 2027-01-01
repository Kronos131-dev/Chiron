import type { ExerciceForm } from './exercise-forms';

export type Charges = 0 | 1 | 2;

export interface FaconDeNoter {
  charges?: number | null;
  unilateral?: boolean;
}

export interface FicheDeCharge {
  typeEquipement: string | null;
  musclePrincipal: string | null;
  charges?: number;
  unilateral?: boolean;
}

const REPS_BRZYCKI = 5;
const REPS_SIGNIFICATIVES = 12;
const MULTIPLICATEUR_A_CINQ = 36 / (37 - REPS_BRZYCKI);
const PENTE_LOG = 0.12;
const TENU_EN_MAIN = ['HALTERES', 'KETTLEBELL'];
const SE_NOTE_DE_DEUX_FACONS = [...TENU_EN_MAIN, 'POULIE', 'MACHINE'];
const MEMBRE_PAR_MUSCLE: Record<string, 'jambe' | 'cote'> = {
  QUADRICEPS: 'jambe',
  ISCHIO_JAMBIERS: 'jambe',
  FESSIERS: 'jambe',
  MOLLETS: 'jambe',
  ADDUCTEURS: 'jambe',
  ABDUCTEURS: 'jambe',
  ABDOMINAUX: 'cote',
  LOMBAIRES: 'cote',
  TRAPEZES: 'cote',
};

function membre(fiche: FicheDeCharge | null): 'bras' | 'jambe' | 'cote' {
  if (!fiche?.musclePrincipal) return 'cote';
  return MEMBRE_PAR_MUSCLE[fiche.musclePrincipal] ?? 'bras';
}

export function chargesDe({ charges }: FaconDeNoter): number {
  return charges ?? 1;
}

export function facteur(facon: FaconDeNoter): number {
  return chargesDe(facon) * (facon.unilateral ? 2 : 1);
}

export function ramener(poids: number, de: FaconDeNoter, vers: FaconDeNoter): number {
  const [avant, apres] = [facteur(de), facteur(vers)];
  return avant && apres ? (poids * avant) / apres : poids;
}

// WHY: Brzycki reste juste jusqu'à 5 répétitions, mais s'emballe au-delà ; un amortissement
// logarithmique plafonné à 12 garde un 1RM crédible sur les séries longues. Même règle que
// Soulevement.java, côté serveur.
export function multiplicateur1Rm(reps: number | null | undefined): number {
  if (!reps || reps <= 0) return 0;
  const effectives = Math.min(reps, REPS_SIGNIFICATIVES);
  if (effectives <= REPS_BRZYCKI) return 36 / (37 - effectives);
  return MULTIPLICATEUR_A_CINQ + PENTE_LOG * Math.log(effectives / REPS_BRZYCKI);
}

export function unRepMax({ poids, reps }: { poids: number | null; reps: number | null }): number {
  if (!poids || !reps) return 0;
  return poids * multiplicateur1Rm(reps);
}

export function poidsPourReps(rm1: number, reps: number): number {
  const multiplicateur = multiplicateur1Rm(reps);
  return rm1 > 0 && multiplicateur > 0 ? rm1 / multiplicateur : 0;
}

export function tonnage(exercices: ExerciceForm[]): number {
  return exercices.reduce((total, exercice) => {
    const souleve = exercice.series
      .flatMap((serie) => [serie, ...serie.degressifs])
      .reduce((somme, { poids, reps }) => somme + (poids ?? 0) * (reps ?? 0), 0);
    return total + souleve * facteur(exercice);
  }, 0);
}

export function chargesParDefaut(fiche: FicheDeCharge | null, unilateral: boolean): number {
  const charges = fiche?.charges ?? 1;
  const gardeSesDeuxCharges =
    TENU_EN_MAIN.includes(fiche?.typeEquipement ?? '') && membre(fiche) === 'jambe';
  if (!unilateral || fiche?.unilateral || gardeSesDeuxCharges) return charges;
  return Math.min(1, charges);
}

export function peutSeNoterDeDeuxFacons(facon: FaconDeNoter, fiche: FicheDeCharge | null): boolean {
  if (!fiche || !chargesDe(facon)) return false;
  if (!SE_NOTE_DE_DEUX_FACONS.includes(fiche.typeEquipement ?? '')) return false;
  return !facon.unilateral || membre(fiche) === 'jambe' || chargesDe(facon) === 2;
}

function materielNote(fiche: FicheDeCharge | null): string {
  const materiel = fiche?.typeEquipement ?? '';
  return SE_NOTE_DE_DEUX_FACONS.includes(materiel) ? materiel : 'MACHINE';
}

export function cleParCharge(fiche: FicheDeCharge | null): string {
  return `charge.par.${materielNote(fiche)}`;
}

export function cleUnitePoids(facon: FaconDeNoter, fiche: FicheDeCharge | null): string {
  const charges = chargesDe(facon);
  if (charges === 0) return 'charge.aide';
  if (charges === 2) return `charge.kg.${materielNote(fiche)}`;
  const seNoteraitParCharge = fiche?.charges === 2 || fiche?.typeEquipement === 'MACHINE';
  return seNoteraitParCharge && !facon.unilateral ? 'charge.kg.total' : 'exCard.kg';
}

export function cleUniteReps({ unilateral }: FaconDeNoter, fiche: FicheDeCharge | null): string {
  return unilateral ? `charge.reps.${membre(fiche)}` : 'execution.reps';
}

export function clesDeLaFaconDeNoter(facon: FaconDeNoter, fiche: FicheDeCharge | null): string[] {
  const unite = cleUnitePoids(facon, fiche);
  const poids = unite === 'exCard.kg' || unite === 'charge.kg.total' ? [] : [unite];
  return facon.unilateral ? [...poids, cleUniteReps(facon, fiche)] : poids;
}
