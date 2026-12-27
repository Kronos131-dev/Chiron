import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const JOUR = process.env.DEMO_JOUR ?? '2026-11-19';
export const HEURE = process.env.DEMO_HEURE ?? '18:10:00';
export const API = process.env.DEMO_API ?? 'http://localhost:9090/api';
export const SITE = process.env.DEMO_SITE ?? 'http://localhost:4200';
export const TRAVAIL = process.env.DEMO_TRAVAIL ?? join(import.meta.dirname, 'travail');
mkdirSync(TRAVAIL, { recursive: true });

const MS_PAR_JOUR = 86_400_000;

export const versDate = (iso) => new Date(`${iso}T00:00:00Z`);
export const versIso = (date) => date.toISOString().slice(0, 10);
export const decaler = (iso, jours) => versIso(new Date(+versDate(iso) + jours * MS_PAR_JOUR));
export const jourDeSemaine = (iso) => (versDate(iso).getUTCDay() + 6) % 7;
export const lundiDe = (iso) => decaler(iso, -jourDeSemaine(iso));
export const ecartEnJours = (debut, fin) => Math.round((versDate(fin) - versDate(debut)) / MS_PAR_JOUR);

export function hasard(graine) {
  let etat = 0;
  for (const lettre of String(graine)) etat = (Math.imul(etat, 31) + lettre.charCodeAt(0)) | 0;
  return () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const entre = (tirage, min, max) => min + tirage() * (max - min);
export const entier = (tirage, min, max) => Math.round(entre(tirage, min, max));

// Lundi : poussée. Mardi : tirage. Jeudi : jambes. Samedi : course. Les simulateurs calent le pouls et
// le sommeil sur ces mêmes jours.
export const SEANCES_DE_LA_SEMAINE = [
  { jour: 0, heure: '18:05', minutes: 68, type: 'poussee' },
  { jour: 1, heure: '18:20', minutes: 64, type: 'tirage' },
  { jour: 2, heure: '12:15', minutes: 42, type: 'hautDuCorps' },
  { jour: 3, heure: '18:10', minutes: 71, type: 'jambes' },
  { jour: 5, heure: '10:00', minutes: 38, type: 'course' },
];
