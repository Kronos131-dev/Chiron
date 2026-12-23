import { ExerciceCatalogue } from '../service/chiron-api';
import { Fiche, rechercher } from '../util/recherche';
import { estUnMuscle } from './statue';

export const GROUPES = [
  'PECTORAUX',
  'DOS',
  'EPAULES',
  'BICEPS',
  'TRICEPS',
  'ABDOMINAUX',
  'QUADRICEPS',
  'ISCHIO_JAMBIERS',
  'FESSIERS',
  'MOLLETS',
  'AVANT_BRAS',
  'TRAPEZES',
  'LOMBAIRES',
  'ADDUCTEURS',
  'ABDUCTEURS',
  'CARDIO',
] as const;

export const MATERIELS = [
  'BARRE',
  'HALTERES',
  'MACHINE',
  'POULIE',
  'POIDS_DU_CORPS',
  'BARRE_FIXE',
  'KETTLEBELL',
  'ELASTIQUE',
  'SANGLES',
  'DISQUE',
  'MEDECINE_BALL',
  'SWISS_BALL',
  'ROULEAU',
  'ANNEAUX',
  'CARDIO',
  'WOD',
  'AUTRE',
] as const;

export const MOUVEMENTS = [
  'POUSSEE',
  'TIRAGE',
  'SQUAT',
  'CHARNIERE',
  'FENTE',
  'ISOLATION',
  'GAINAGE',
  'ROTATION',
  'EXPLOSIF',
  'PORTE',
  'CARDIO',
  'MOBILITE',
  'ETIREMENT',
] as const;

export const NIVEAUX = ['DEBUTANT', 'INTERMEDIAIRE', 'AVANCE'] as const;

export interface Filtres {
  texte: string;
  muscle: string | null;
  materiels: string[];
  mouvements: string[];
  niveaux: string[];
}

export const AUCUN_FILTRE: Filtres = {
  texte: '',
  muscle: null,
  materiels: [],
  mouvements: [],
  niveaux: [],
};

const VARIANTES_MAX = 8;

export function nombreDeFiltres({ materiels, mouvements, niveaux }: Filtres): number {
  return materiels.length + mouvements.length + niveaux.length;
}

export function estVide(filtres: Filtres): boolean {
  return !filtres.texte.trim() && !filtres.muscle && !nombreDeFiltres(filtres);
}

function accepte(choisis: string[], valeur: string | null): boolean {
  return !choisis.length || (valeur !== null && choisis.includes(valeur));
}

function travaille(exercice: ExerciceCatalogue, muscle: string): boolean {
  return exercice.musclePrincipal === muscle || exercice.mouvement === muscle;
}

export function filtrer(fiches: Fiche<ExerciceCatalogue>[], filtres: Filtres): ExerciceCatalogue[] {
  const { texte, muscle, materiels, mouvements, niveaux } = filtres;
  return rechercher(
    fiches.filter(
      ({ element }) =>
        (!muscle || travaille(element, muscle)) &&
        accepte(materiels, element.typeEquipement) &&
        accepte(mouvements, element.mouvement) &&
        accepte(niveaux, element.difficulte),
    ),
    texte,
  );
}

export function variantes(
  exercice: ExerciceCatalogue,
  exercices: ExerciceCatalogue[],
): ExerciceCatalogue[] {
  const proches = exercices.filter(
    (autre) =>
      autre.id !== exercice.id &&
      autre.musclePrincipal === exercice.musclePrincipal &&
      autre.mouvement === exercice.mouvement,
  );
  const dejaVus = new Set([exercice.typeEquipement]);
  const autreMateriel = proches.filter(({ typeEquipement }) => {
    if (dejaVus.has(typeEquipement)) return false;
    dejaVus.add(typeEquipement);
    return true;
  });
  return [...new Set([...autreMateriel, ...proches])].slice(0, VARIANTES_MAX);
}

export function imageDuMuscle(muscle: string | null): string {
  const connu = muscle !== null && (estUnMuscle(muscle) || muscle === 'CARDIO');
  return `/images/muscles/${connu ? muscle : 'CARDIO'}.webp`;
}
