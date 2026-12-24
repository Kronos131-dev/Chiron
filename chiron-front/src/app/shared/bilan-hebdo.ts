export interface BilanHebdo {
  lundi: string;
  dernierJour: string;
  entrainement: {
    seances: number;
    series: number;
    minutes: number;
    tonnage: number;
    kilometres: number;
    seriesParMuscle: Record<string, number>;
    records: { exercice: string; reps: number; poids: number }[];
  };
  nutrition: {
    joursNotes: number;
    kcal: number | null;
    proteines: number | null;
    cibleKcal: number | null;
    cibleProteines: number | null;
  };
  forme: {
    sommeilHeures: number | null;
    fcRepos: number | null;
    vfcMs: number | null;
    pas: number | null;
    chargeCardio: number | null;
    energie: number | null;
    fatigue: number | null;
    courbatures: number | null;
  };
  poidsKg: number | null;
}

export interface ComparaisonHebdo {
  semaine: BilanHebdo;
  precedente: BilanHebdo;
}

export interface MesureDeLaSemaine {
  cle: string;
  valeur: number;
  ecart: number | null;
  cible: number | null;
  decimales: number;
}

export interface MuscleDeLaSemaine {
  muscle: string;
  series: number;
  avant: number;
  part: number;
  partAvant: number;
}

type Lecture = (bilan: BilanHebdo) => number | null;

interface Mesure {
  cle: string;
  lire: Lecture;
  cible?: Lecture;
  decimales?: number;
}

const NUTRITION: Mesure[] = [
  { cle: 'bilan.kcal', lire: (b) => b.nutrition.kcal, cible: (b) => b.nutrition.cibleKcal },
  {
    cle: 'bilan.proteines',
    lire: (b) => b.nutrition.proteines,
    cible: (b) => b.nutrition.cibleProteines,
  },
  { cle: 'bilan.joursNotes', lire: (b) => b.nutrition.joursNotes || null },
  { cle: 'bilan.poids', lire: (b) => b.poidsKg, decimales: 1 },
];

const FORME: Mesure[] = [
  { cle: 'bilan.sommeil', lire: (b) => b.forme.sommeilHeures, decimales: 1 },
  { cle: 'bilan.energie', lire: (b) => b.forme.energie, decimales: 1 },
  { cle: 'bilan.courbatures', lire: (b) => b.forme.courbatures, decimales: 1 },
  { cle: 'bilan.fcRepos', lire: (b) => b.forme.fcRepos },
  { cle: 'bilan.pas', lire: (b) => b.forme.pas },
];

export function estVide({ entrainement, nutrition, forme, poidsKg }: BilanHebdo): boolean {
  return (
    !entrainement.seances &&
    !nutrition.joursNotes &&
    poidsKg === null &&
    Object.values(forme).every((valeur) => valeur === null)
  );
}

export function mesuresDeNutrition(comparaison: ComparaisonHebdo): MesureDeLaSemaine[] {
  return comparer(NUTRITION, comparaison);
}

export function mesuresDeForme(comparaison: ComparaisonHebdo): MesureDeLaSemaine[] {
  return comparer(FORME, comparaison);
}

export function musclesDeLaSemaine({ semaine, precedente }: ComparaisonHebdo): MuscleDeLaSemaine[] {
  const maintenant = semaine.entrainement.seriesParMuscle;
  const avant = precedente.entrainement.seriesParMuscle;
  const plafond = Math.max(1, ...Object.values(maintenant), ...Object.values(avant));
  return [...new Set([...Object.keys(maintenant), ...Object.keys(avant)])]
    .map((muscle) => ({
      muscle,
      series: maintenant[muscle] ?? 0,
      avant: avant[muscle] ?? 0,
      part: ((maintenant[muscle] ?? 0) / plafond) * 100,
      partAvant: ((avant[muscle] ?? 0) / plafond) * 100,
    }))
    .filter(({ series, avant }) => series || avant)
    .sort((a, b) => b.series - a.series || b.avant - a.avant);
}

function comparer(
  mesures: Mesure[],
  { semaine, precedente }: ComparaisonHebdo,
): MesureDeLaSemaine[] {
  return mesures.flatMap(({ cle, lire, cible, decimales = 0 }) => {
    const valeur = lire(semaine);
    if (valeur === null) return [];
    const avant = lire(precedente);
    const arrondi = (nombre: number) => Number(nombre.toFixed(decimales));
    return {
      cle,
      valeur: arrondi(valeur),
      ecart: avant === null ? null : arrondi(arrondi(valeur) - arrondi(avant)),
      cible: cible?.(semaine) ?? null,
      decimales,
    };
  });
}
