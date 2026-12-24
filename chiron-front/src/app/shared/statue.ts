import { MuscleSollicite } from '../service/chiron-api';

export const MUSCLES = [
  'PECTORAUX',
  'EPAULES',
  'BICEPS',
  'TRICEPS',
  'AVANT_BRAS',
  'TRAPEZES',
  'DOS',
  'LOMBAIRES',
  'ABDOMINAUX',
  'QUADRICEPS',
  'ISCHIO_JAMBIERS',
  'FESSIERS',
  'MOLLETS',
  'ADDUCTEURS',
  'ABDUCTEURS',
] as const;

export type Muscle = (typeof MUSCLES)[number];
export type Chaleurs = Partial<Record<Muscle, number>>;

interface CadreDeStatue {
  largeur: number;
  hauteur: number;
  muscles: readonly Muscle[];
}

const DEVANT: readonly Muscle[] = [
  'PECTORAUX',
  'EPAULES',
  'BICEPS',
  'TRICEPS',
  'AVANT_BRAS',
  'TRAPEZES',
  'ABDOMINAUX',
  'DOS',
];
const DERRIERE: readonly Muscle[] = [
  'DOS',
  'TRAPEZES',
  'LOMBAIRES',
  'EPAULES',
  'TRICEPS',
  'AVANT_BRAS',
  'BICEPS',
];
const FENTE: readonly Muscle[] = [
  'QUADRICEPS',
  'ISCHIO_JAMBIERS',
  'ADDUCTEURS',
  'ABDUCTEURS',
  'MOLLETS',
  'FESSIERS',
  'ABDOMINAUX',
];

const PORTRAIT = { largeur: 720, hauteur: 960 };
const PANORAMA = { largeur: 1400, hauteur: 868 };
const PLANCHE_ANATOMIQUE = { largeur: 400, hauteur: 960 };

export const CADRES = {
  buste: { ...PORTRAIT, muscles: DEVANT },
  dos: { ...PORTRAIT, muscles: DERRIERE },
  jambes: { ...PORTRAIT, muscles: FENTE },
  'buste-large': { ...PANORAMA, muscles: DEVANT },
  'dos-large': { ...PANORAMA, muscles: DERRIERE },
  'jambes-large': { ...PANORAMA, muscles: FENTE },
  pied: { largeur: 600, hauteur: 800, muscles: MUSCLES },
  'pied-large': { largeur: 864, hauteur: 1080, muscles: MUSCLES },
  face: { ...PLANCHE_ANATOMIQUE, muscles: MUSCLES.filter((muscle) => muscle !== 'LOMBAIRES') },
  verso: {
    ...PLANCHE_ANATOMIQUE,
    muscles: MUSCLES.filter((muscle) => muscle !== 'PECTORAUX' && muscle !== 'ABDOMINAUX'),
  },
} satisfies Record<string, CadreDeStatue>;

export type Cadre = keyof typeof CADRES;
export type Pose = 'buste' | 'dos' | 'jambes' | 'pied';

const EFFORT_CARDIO: Chaleurs = {
  QUADRICEPS: 0.95,
  MOLLETS: 0.9,
  ISCHIO_JAMBIERS: 0.8,
  FESSIERS: 0.75,
  ABDOMINAUX: 0.45,
  PECTORAUX: 0.35,
};
const CHALEUR_D_UN_MUSCLE_A_PEINE_SOLLICITE = 0.25;
const CHALEUR_SECONDAIRE = 0.45;

const HAUT_DU_CORPS_DE_FACE: Muscle[] = ['PECTORAUX', 'EPAULES', 'BICEPS', 'TRICEPS', 'ABDOMINAUX'];
const HAUT_DU_CORPS_DE_DOS: Muscle[] = ['DOS', 'TRAPEZES', 'LOMBAIRES'];
const BAS_DU_CORPS: Muscle[] = [
  'QUADRICEPS',
  'ISCHIO_JAMBIERS',
  'FESSIERS',
  'MOLLETS',
  'ADDUCTEURS',
  'ABDUCTEURS',
];

export function estUnMuscle(nom: string): nom is Muscle {
  return (MUSCLES as readonly string[]).includes(nom);
}

export function chaleursDeLaSeance(muscles: readonly MuscleSollicite[]): Chaleurs {
  const parMuscle = muscles.filter(({ muscle }) => estUnMuscle(muscle));
  const plusSollicite = Math.max(...parMuscle.map(({ series }) => series), 0);
  const chaleurs: Chaleurs = muscles.some(({ muscle }) => muscle === 'CARDIO')
    ? { ...EFFORT_CARDIO }
    : {};
  for (const { muscle, series } of parMuscle) {
    const chaleur =
      CHALEUR_D_UN_MUSCLE_A_PEINE_SOLLICITE +
      (1 - CHALEUR_D_UN_MUSCLE_A_PEINE_SOLLICITE) * (series / plusSollicite);
    chaleurs[muscle as Muscle] = Math.max(chaleur, chaleurs[muscle as Muscle] ?? 0);
  }
  return chaleurs;
}

export interface MusclesVises {
  musclePrincipal: string | null;
  musclesSecondaires: string[];
}

export function chaleursDeLExercice({
  musclePrincipal,
  musclesSecondaires,
}: MusclesVises): Chaleurs {
  return {
    ...Object.fromEntries(
      musclesSecondaires.filter(estUnMuscle).map((muscle) => [muscle, CHALEUR_SECONDAIRE]),
    ),
    ...(musclePrincipal && estUnMuscle(musclePrincipal) ? { [musclePrincipal]: 1 } : {}),
  };
}

const ORDRE_D_EMBRASEMENT: readonly Muscle[] = [
  'EPAULES',
  'PECTORAUX',
  'BICEPS',
  'TRICEPS',
  'DOS',
  'TRAPEZES',
  'ABDOMINAUX',
  'AVANT_BRAS',
  'QUADRICEPS',
  'LOMBAIRES',
  'FESSIERS',
  'ISCHIO_JAMBIERS',
  'ADDUCTEURS',
  'ABDUCTEURS',
  'MOLLETS',
];
const ETALEMENT = 0.6;

export function embrasement(ardeur: number): Chaleurs {
  const dernier = ORDRE_D_EMBRASEMENT.length - 1;
  return Object.fromEntries(
    ORDRE_D_EMBRASEMENT.map((muscle, rang) => {
      const seuil = (rang / dernier) * ETALEMENT;
      return [muscle, Math.min(1, Math.max(0, (ardeur - seuil) / (1 - ETALEMENT)))];
    }),
  );
}

export function posePour(chaleurs: Chaleurs): Pose {
  const chaleurDe = (muscles: Muscle[]) =>
    Math.max(...muscles.map((muscle) => chaleurs[muscle] ?? 0));
  const devant = chaleurDe(HAUT_DU_CORPS_DE_FACE);
  const derriere = chaleurDe(HAUT_DU_CORPS_DE_DOS);
  const bas = chaleurDe(BAS_DU_CORPS);
  if (bas > Math.max(devant, derriere)) return 'jambes';
  return derriere > devant ? 'dos' : 'buste';
}
