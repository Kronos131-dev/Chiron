/**
 * Form models shared by Session (workout execution), ProgrammeBuilder (programme edit/create),
 * and ExerciceCard (the inline editable exercise sub-component).
 *
 * Kept here so all three stay in sync — adding a field to ExerciceForm must apply everywhere.
 */

import { WOD_SPECS } from './wod-specs';

export interface DegressifForm {
  id: number | string;
  poids: number | null;
  reps: number | null;
}

export interface SerieForm {
  id: number | string;
  poids: number | null;
  reps: number | null;
  degressifs: DegressifForm[];
  commentaire?: string | null;
  // ── Paramètres cardio (null pour la musculation) ──
  dureeMin?: number | null;
  distanceM?: number | null;
  allureKmh?: number | null;
  pentePct?: number | null;
  /** Calories brûlées, calculées côté serveur (lecture seule côté front). */
  calories?: number | null;
  /** Trace GPS d'une sortie en extérieur, téléversée avant l'enregistrement de la séance. */
  courseTraceId?: number | null;
  videoCle?: string | null;
  serieId?: number | null;
  faite?: boolean;
  record?: boolean;
}

export type BlockType = 'SUPERSET' | 'BISET';

/** Types de cardio — miroir de l'enum backend {@code CardioType}. */
export type CardioType = 'MARCHE_PENTE' | 'COURSE' | 'COURSE_EXTERIEUR' | 'RAMEUR' | 'SKIERG';

export type WodType = 'CINDY';

export interface ExerciceForm {
  id: number | string;
  nom: string;
  definitionId?: number;
  /** Type de cardio si l'exercice en est un, sinon absent/null. */
  cardioType?: CardioType | null;
  wodType?: WodType | null;
  /** Note libre facultative sur l'exercice (ressenti, point à savoir, condition…). */
  commentaire?: string | null;
  unilateral?: boolean;
  charges?: number;
  reposSecondes?: number | null;
  series: SerieForm[];
  /**
   * Identifiant de groupe (superset/biset). Deux exercices consécutifs partageant
   * le même {@code blockId} sont enchaînés sans repos. Absent ou null = exo isolé.
   */
  blockId?: number | null;
  /** Nature du groupage. Cohérent entre tous les membres d'un même bloc. */
  blockType?: BlockType | null;
}

/**
 * Generate a UI-only identifier for dynamically created rows (exercice / serie / degressif).
 * The backend assigns the real numeric id on save; we only need uniqueness for `track` keys.
 */
export function generateFormId(): string {
  return Math.random().toString(36).substring(2, 11) + '_' + Date.now();
}

/**
 * Build a default empty exercise with one empty serie — used both by the "+ Add exercise"
 * action and as the seed when the user creates a brand-new programme.
 */
export function makeEmptyExercice(
  nom: string = '',
  definitionId?: number,
  cardioType?: CardioType | null,
  wodType?: WodType | null,
): ExerciceForm {
  return {
    id: generateFormId(),
    nom,
    definitionId,
    cardioType: cardioType ?? null,
    wodType: wodType ?? null,
    commentaire: '',
    unilateral: false,
    series: [makeSerieFor(cardioType, wodType)],
  };
}

export function makeSerieFor(cardioType?: CardioType | null, wodType?: WodType | null): SerieForm {
  if (wodType) return makeEmptyWodSerie(wodType);
  return cardioType ? makeEmptyCardioSerie() : makeEmptySerie();
}

export function makeEmptySerie(): SerieForm {
  return {
    id: generateFormId(),
    poids: null,
    reps: null,
    degressifs: [],
  };
}

/** Série cardio vide : pas de poids/reps, mais des paramètres d'effort. */
export function makeEmptyCardioSerie(): SerieForm {
  return {
    id: generateFormId(),
    poids: null,
    reps: null,
    degressifs: [],
    dureeMin: null,
    distanceM: null,
    allureKmh: null,
    pentePct: null,
    calories: null,
  };
}

export function makeEmptyWodSerie(wodType: WodType): SerieForm {
  return {
    id: generateFormId(),
    poids: 0,
    reps: null,
    degressifs: [],
    dureeMin: WOD_SPECS[wodType].dureeMin,
  };
}

export function makeEmptyDegressif(): DegressifForm {
  return {
    id: generateFormId(),
    poids: null,
    reps: null,
  };
}

export function seriesFromDto(series: any[]): SerieForm[] {
  if (!series || series.length === 0) {
    return [makeEmptySerie()];
  }

  return series.map((dto) => ({
    id: generateFormId(),
    poids: dto.poids ?? null,
    reps: dto.reps ?? null,
    degressifs: (dto.degressifs ?? []).map((deg: any) => ({
      id: generateFormId(),
      poids: deg.poids ?? null,
      reps: deg.reps ?? null,
    })),
    commentaire: dto.commentaire ?? null,
    dureeMin: dto.dureeMin ?? null,
    distanceM: dto.distanceM ?? null,
    allureKmh: dto.allureKmh ?? null,
    pentePct: dto.pentePct ?? null,
    calories: dto.calories ?? null,
    courseTraceId: dto.courseTraceId ?? null,
    videoCle: dto.videoCle ?? null,
    serieId: dto.id ?? null,
  }));
}

// WHY: la trace GPS et la vidéo appartiennent à la série du jour. Les reporter dans une séance type
// ou une nouvelle séance rattacherait celles d'aujourd'hui à toutes les suivantes.
export function pourUneAutreSeance<T extends Pick<SerieForm, 'courseTraceId' | 'videoCle'>>(
  serie: T,
): T {
  return { ...serie, courseTraceId: null, videoCle: null };
}

export function exerciceFormFromDto(dto: any): ExerciceForm {
  return {
    id: dto.id ?? generateFormId(),
    nom: dto.nom,
    definitionId: dto.exerciceDefinitionId ?? undefined,
    cardioType: dto.cardioType ?? null,
    wodType: dto.wodType ?? null,
    commentaire: dto.commentaire ?? '',
    unilateral: dto.unilateral ?? false,
    charges: dto.charges ?? undefined,
    blockId: dto.blockId ?? null,
    blockType: dto.blockType ?? null,
    reposSecondes: dto.reposSecondes ?? null,
    series: dto.series?.length ? seriesFromDto(dto.series) : [],
  };
}

function nombreOuNull(valeur: number | null | undefined): number | null {
  return valeur != null ? Number(valeur) : null;
}

export function serieFormToDto(serie: SerieForm) {
  return {
    poids: nombreOuNull(serie.poids) ?? 0,
    reps: nombreOuNull(serie.reps) ?? 0,
    commentaire: serie.commentaire ?? '',
    dureeMin: nombreOuNull(serie.dureeMin),
    distanceM: nombreOuNull(serie.distanceM),
    allureKmh: nombreOuNull(serie.allureKmh),
    pentePct: nombreOuNull(serie.pentePct),
    courseTraceId: serie.courseTraceId ?? null,
    videoCle: serie.videoCle ?? null,
    degressifs: serie.degressifs.map((degressif) => ({
      poids: nombreOuNull(degressif.poids) ?? 0,
      reps: nombreOuNull(degressif.reps) ?? 0,
    })),
  };
}

export function exerciceFormToDto(exercice: ExerciceForm) {
  return {
    nom: exercice.nom,
    commentaire: exercice.commentaire ?? '',
    unilateral: exercice.unilateral ?? false,
    charges: exercice.charges ?? null,
    exerciceDefinitionId: exercice.definitionId ?? null,
    blockId: exercice.blockId ?? null,
    blockType: exercice.blockType ?? null,
    reposSecondes: exercice.reposSecondes ?? null,
    series: exercice.series.map(serieFormToDto),
  };
}
