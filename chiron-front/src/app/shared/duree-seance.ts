import { durationMinutes } from '../util/duration';

export interface SeanceChronometree {
  startTime?: string | null;
  endTime?: string | null;
  exercices?: readonly { cardioType?: string | null }[] | null;
}

const MUSCULATION_MAX = 4 * 60;
const CARDIO_MAX = 24 * 60;

// WHY: jumeau de DureeSeance.java. Au-delà de ces bornes, la séance a été oubliée ouverte et son
// heure de fin est celle où l'application a été rouverte : la durée est inconnue, pas plafonnée.
export function minutesDeSeance(seance: SeanceChronometree): number | null {
  const minutes = durationMinutes(seance.startTime ?? null, seance.endTime);
  if (minutes === null) return null;
  return minutes <= (estDuCardio(seance) ? CARDIO_MAX : MUSCULATION_MAX) ? minutes : null;
}

function estDuCardio({ exercices }: SeanceChronometree): boolean {
  return !!exercices?.length && exercices.every(({ cardioType }) => cardioType);
}
