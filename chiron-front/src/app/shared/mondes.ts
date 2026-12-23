import { PerformanceExercise } from '../service/chiron-api';
import { TIERS } from './tiers';

export type Atmosphere = 'poussiere' | 'embruns' | 'braises' | 'opales' | 'orage' | 'or';

// WHY: nginx sert les images « immutable » pour un an. Des images redessinées changent donc de
// dossier, sinon un navigateur qui a déjà vu ce monde garderait les anciennes.
export interface Monde {
  niveau: number;
  dossier: string;
  module: number;
  fronton: number;
  socle: number;
  centre: number;
  retrait: number;
  remontee: number;
  force: number;
  atmosphere: Atmosphere;
}

export interface RangSuivant {
  niveau: number;
  nom: string;
  paliersManquants: number;
  exercices: PerformanceExercise[];
}

export const NIVEAU_MAX = TIERS.length;
const EXERCICES_COMPTES = 3;

const MONDES: readonly Monde[] = [
  {
    niveau: 1,
    dossier: '/images/mondes/1-v2',
    module: 3.2,
    fronton: 8.7,
    socle: 2.5,
    centre: 5.75,
    retrait: 0.62,
    remontee: 0,
    force: 0.55,
    atmosphere: 'poussiere',
  },
  {
    niveau: 2,
    dossier: '/images/mondes/2',
    module: 2.4,
    fronton: 10.3,
    socle: 2,
    centre: 7.3,
    retrait: 0.62,
    remontee: 0,
    force: 0.6,
    atmosphere: 'embruns',
  },
  {
    niveau: 3,
    dossier: '/images/mondes/3',
    module: 2,
    fronton: 10.6,
    socle: 2,
    centre: 7.35,
    retrait: 0.62,
    remontee: 0,
    force: 0.7,
    atmosphere: 'poussiere',
  },
  {
    niveau: 4,
    dossier: '/images/mondes/4',
    module: 1.2,
    fronton: 10.3,
    socle: 1.9,
    centre: 6.95,
    retrait: 0.7,
    remontee: 0,
    force: 0.9,
    atmosphere: 'braises',
  },
  {
    niveau: 5,
    dossier: '/images/mondes/5',
    module: 1.2,
    fronton: 10.7,
    socle: 1.9,
    centre: 5.95,
    retrait: 0.7,
    remontee: 0.95,
    force: 0.9,
    atmosphere: 'braises',
  },
  {
    niveau: 6,
    dossier: '/images/mondes/6',
    module: 2.4,
    fronton: 11,
    socle: 2,
    centre: 7.55,
    retrait: 0.7,
    remontee: 0.4,
    force: 0.5,
    atmosphere: 'opales',
  },
  {
    niveau: 7,
    dossier: '/images/mondes/7',
    module: 1.6,
    fronton: 12.6,
    socle: 2,
    centre: 7.95,
    retrait: 0.7,
    remontee: 0.95,
    force: 0.45,
    atmosphere: 'orage',
  },
  {
    niveau: 8,
    dossier: '/images/mondes/8',
    module: 1,
    fronton: 11.7,
    socle: 2,
    centre: 7.95,
    retrait: 0.75,
    remontee: 0.15,
    force: 0.38,
    atmosphere: 'or',
  },
];

export function niveauValide(niveau: number | null | undefined): number {
  return Math.max(1, Math.min(NIVEAU_MAX, Math.round(Number(niveau)) || 1));
}

export function mondeDuNiveau(niveau: number | null | undefined): Monde {
  return MONDES[niveauValide(niveau) - 1];
}

export function rangSuivant(
  niveau: number,
  performances: readonly PerformanceExercise[],
): RangSuivant | null {
  if (niveau >= NIVEAU_MAX || !performances.length) return null;
  const exercices = [...performances]
    .sort(
      (a, b) =>
        b.tierLevel - a.tierLevel || Number(b.recordedAt !== null) - Number(a.recordedAt !== null),
    )
    .slice(0, EXERCICES_COMPTES);
  const acquis = exercices.reduce((somme, { tierLevel }) => somme + tierLevel, 0);
  return {
    niveau: niveau + 1,
    nom: TIERS[niveau].name,
    paliersManquants: Math.max(1, (niveau + 1) * exercices.length - acquis),
    exercices,
  };
}
