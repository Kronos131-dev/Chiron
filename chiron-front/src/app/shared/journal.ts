import { SanteActiviteDto } from '../service/chiron-api';
import { durationMinutes } from '../util/duration';
import { jourIso } from '../util/dates';
import { ExerciceForm, exerciceFormFromDto } from './exercise-forms';
import { tonnage } from './soulevement';

export interface SeanceJournal {
  id: number;
  titre: string;
  quand: Date;
  jour: string;
  tonnage: number;
  series: number;
  minutes: number | null;
  exercices: ExerciceForm[];
}

export interface JourCalendrier {
  iso: string;
  numero: number;
  seances: SeanceJournal[];
  chaleur: number;
}

const CHALEUR_D_UNE_SEANCE_SANS_CHARGE = 0.58;

export function lireSeance(dto: any): SeanceJournal {
  const exercices: ExerciceForm[] = (dto.exercices ?? []).map(exerciceFormFromDto);
  const quand = new Date(dto.startTime);
  return {
    id: dto.id,
    titre: dto.titre ?? '',
    quand,
    jour: jourIso(quand),
    tonnage: tonnage(exercices),
    series: exercices.reduce((total, { series }) => total + series.length, 0),
    minutes: durationMinutes(dto.startTime, dto.endTime),
    exercices,
  };
}

export function moisDe(date: Date): string {
  return jourIso(date).slice(0, 7);
}

export function moisDecale(mois: string, ecart: number): string {
  const [annee, numero] = mois.split('-').map(Number);
  return moisDe(new Date(annee, numero - 1 + ecart, 1));
}

export function estUnMois(texte: string | undefined): texte is string {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(texte ?? '');
}

export function joursDuMois(mois: string, seances: SeanceJournal[]): (JourCalendrier | null)[] {
  const [annee, numero] = mois.split('-').map(Number);
  const casesVides = (new Date(annee, numero - 1, 1).getDay() + 6) % 7;
  const nombre = new Date(annee, numero, 0).getDate();
  const maximum = Math.max(1, ...seances.map(({ tonnage }) => tonnage));
  const jours = Array.from({ length: nombre }, (_, rang): JourCalendrier => {
    const iso = `${mois}-${String(rang + 1).padStart(2, '0')}`;
    const duJour = seances.filter(({ jour }) => jour === iso);
    const souleve = duJour.reduce((total, seance) => total + seance.tonnage, 0);
    const part = Math.min(1, souleve / maximum);
    return {
      iso,
      numero: rang + 1,
      seances: duJour,
      chaleur: duJour.length
        ? CHALEUR_D_UNE_SEANCE_SANS_CHARGE + (1 - CHALEUR_D_UNE_SEANCE_SANS_CHARGE) * part
        : 0,
    };
  });
  return [...Array.from({ length: casesVides }, () => null), ...jours];
}

export function activitesParSeance(
  activites: SanteActiviteDto[],
): ReadonlyMap<number, SanteActiviteDto> {
  return new Map(
    activites.flatMap((activite) =>
      activite.seanceId === null ? [] : [[activite.seanceId, activite] as const],
    ),
  );
}
