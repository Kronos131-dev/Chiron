export type MomentDuJour = 'nuit' | 'matin' | 'apresMidi' | 'soir';

const MS_PAR_JOUR = 86_400_000;
const ESPACE_INSECABLE = '\u00a0';

export function momentDuJour(date: Date): MomentDuJour {
  const heure = date.getHours();
  if (heure < 5) return 'nuit';
  if (heure < 12) return 'matin';
  return heure < 18 ? 'apresMidi' : 'soir';
}

export function jourIso(date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

export function decalerLeJour(jour: string, jours: number): string {
  const date = new Date(`${jour}T12:00:00`);
  date.setDate(date.getDate() + jours);
  return jourIso(date);
}

export function lundiDe(jour: string): string {
  const rang = (new Date(`${jour}T12:00:00`).getDay() + 6) % 7;
  return decalerLeJour(jour, -rang);
}

export function joursEcoules(depuis: string, maintenant: Date): number {
  const debut = new Date(depuis);
  const minuit = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((minuit(maintenant) - minuit(debut)) / MS_PAR_JOUR);
}

export function ilYA(depuis: string, maintenant: Date, langue: string): string {
  const jours = joursEcoules(depuis, maintenant);
  const format = new Intl.RelativeTimeFormat(langue, { numeric: 'auto' });
  if (jours < 14) return insecable(format.format(-jours, 'day'));
  if (jours < 60) return insecable(format.format(-Math.round(jours / 7), 'week'));
  return insecable(format.format(-Math.round(jours / 30.4), 'month'));
}

function insecable(texte: string): string {
  return texte.replaceAll(' ', ESPACE_INSECABLE);
}
