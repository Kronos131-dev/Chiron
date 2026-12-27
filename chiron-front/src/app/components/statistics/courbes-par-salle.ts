import { ExerciseProgressPoint, Salle } from '../../service/chiron-api';

const COULEURS_DISTINCTES = 5;

export interface CourbeDeSalle {
  salle: string | null;
  rang: number | null;
  points: (ExerciseProgressPoint | null)[];
}

// WHY: une machine ne pèse pas pareil d'une salle à l'autre. Réunies sur une seule ligne, deux salles
// dessinent des dents de scie qui ressemblent à des progrès et à des chutes. Le rang suit l'ordre de
// création de toutes les salles, pas le nombre de séances ni l'exercice : sa couleur ne bouge pas.
export function courbesParSalle(points: ExerciseProgressPoint[], salles: Salle[]): CourbeDeSalle[] {
  const distinctes = [...salles]
    .sort((a, b) => b.seances - a.seances || a.id - b.id)
    .slice(0, COULEURS_DISTINCTES)
    .sort((a, b) => a.id - b.id);
  const courbes = distinctes
    .map(({ id, nom }, rang) => ({
      salle: nom,
      rang,
      points: points.map((point) => (point.salleId === id ? point : null)),
    }))
    .filter(({ points }) => points.some(Boolean));
  if (courbes.length < 2) return [];
  const ailleurs = points.map((point) =>
    distinctes.some(({ id }) => id === point.salleId) ? null : point,
  );
  return ailleurs.some(Boolean)
    ? [...courbes, { salle: null, rang: null, points: ailleurs }]
    : courbes;
}
