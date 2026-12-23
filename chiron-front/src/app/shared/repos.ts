import { ExerciceForm, SerieForm } from './exercise-forms';

export interface ReposPrefs {
  defaut: number;
  lourd: number | null;
  fin: number | null;
}

export const REPOS_PAR_DEFAUT: ReposPrefs = { defaut: 180, lourd: null, fin: null };
export const REPOS_MIN = 15;
export const REPOS_MAX = 900;
export const PAS_DE_REPOS = 15;
export const REPS_LOURDES = 5;

const DEBUT_DE_LA_FIN = 2 / 3;

export function estLourde({ reps }: Pick<SerieForm, 'reps'>): boolean {
  return !!reps && reps <= REPS_LOURDES;
}

export function estEnFinDeSeance(exercices: ExerciceForm[], exercice: ExerciceForm): boolean {
  const rang = exercices.findIndex(({ id }) => id === exercice.id);
  return exercices.length > 2 && rang >= Math.ceil(exercices.length * DEBUT_DE_LA_FIN);
}

export function dureeDuRepos(
  prefs: ReposPrefs,
  exercices: ExerciceForm[],
  exercice: ExerciceForm,
  serie: Pick<SerieForm, 'reps'>,
): number {
  if (exercice.reposSecondes) return exercice.reposSecondes;
  if (prefs.lourd && estLourde(serie)) return prefs.lourd;
  if (prefs.fin && estEnFinDeSeance(exercices, exercice)) return prefs.fin;
  return prefs.defaut;
}
