import type { ActionSeance, OrdreSeance, SeanceSuivie } from '../service/chiron-api';
import type { ExerciceForm } from './exercise-forms';

export function exercicesSuivis(exercices: ExerciceForm[]): SeanceSuivie['exercices'] {
  return exercices.map((exercice) => ({
    id: String(exercice.id),
    nom: exercice.nom,
    definitionId: exercice.definitionId ?? null,
    blockId: exercice.blockId ?? null,
    blockType: exercice.blockType ?? null,
    unilateral: exercice.unilateral ?? false,
    charges: exercice.charges ?? null,
    sansCharge: !!exercice.cardioType || !!exercice.wodType,
    series: exercice.series.map(({ id, poids, reps, faite }) => ({
      id: String(id),
      poids,
      reps,
      faite: !!faite,
    })),
  }));
}

export function resituer(
  { actions, reperes }: Pick<OrdreSeance, 'actions' | 'reperes'>,
  exercices: ExerciceForm[],
): ActionSeance[] | null {
  const rangActuel = (numero: number) =>
    numero > reperes.length
      ? exercices.length + numero - reperes.length
      : exercices.findIndex(({ id }) => String(id) === reperes[numero - 1].id) + 1;
  const serieActuelle = (numero: number, cible: number) => {
    const connues = reperes[cible - 1]?.series;
    if (!connues) return numero;
    const { series } = exercices[rangActuel(cible) - 1];
    return numero > connues.length
      ? series.length + numero - connues.length
      : series.findIndex(({ id }) => String(id) === connues[numero - 1]) + 1;
  };

  const situees: ActionSeance[] = [];
  for (const action of actions) {
    const cible = action.cible && rangActuel(action.cible);
    const avec = action.avec && rangActuel(action.avec);
    if (cible === 0 || avec === 0) return null;
    const serie = action.serie && action.cible ? serieActuelle(action.serie, action.cible) : null;
    if (serie === 0) return null;
    situees.push({ ...action, cible, avec, serie });
  }
  return situees;
}
