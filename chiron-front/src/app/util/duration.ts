/**
 * Helpers de durée de séance, partagés par la page Statistiques et le Journal.
 */

export interface DureeSeance {
  minutes: number;
  estimee: boolean;
}

/**
 * Durée d'une séance en minutes entières.
 *
 * @param startIso Heure de début (ISO string) ou null.
 * @param endIso   Heure de fin (ISO string) ou null/undefined.
 * @return Minutes entières si les deux dates sont valides et fin > début, sinon null.
 */
export function durationMinutes(startIso: string | null, endIso?: string | null): number | null {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (isNaN(start) || isNaN(end) || end <= start) return null;
  return Math.round((end - start) / 60000);
}

/**
 * Met en forme une durée en minutes (format brut).
 *
 * @param min Durée en minutes, ou null.
 * @return « — » si null/0, sinon « 72 min ».
 */
export function formatDuration(min: number | null): string {
  if (min == null || min <= 0) return '—';
  return `${Math.round(min)} min`;
}

export function dureeComptee({ minutes, estimee }: DureeSeance): string {
  return `${estimee ? '≈\u00a0' : ''}${dureeLisible(minutes)}`;
}

export function dureeLisible(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total}\u00a0min`;
  return `${Math.floor(total / 60)}\u00a0h\u00a0${String(total % 60).padStart(2, '0')}`;
}

export function chronometre(secondes: number): string {
  const total = Math.max(0, Math.floor(secondes));
  const heures = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const deux = (n: number) => String(n).padStart(2, '0');
  const reste = `${deux(minutes)}:${deux(total % 60)}`;
  return heures > 0 ? `${heures}:${reste}` : reste;
}
