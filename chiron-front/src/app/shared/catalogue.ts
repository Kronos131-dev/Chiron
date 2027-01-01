import { ExerciceCatalogue, Sexe } from '../service/chiron-api';
import { Fiche, Trouvaille, rechercher } from '../util/recherche';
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

const BAS_DU_CORPS: readonly string[] = [
  'QUADRICEPS',
  'ISCHIO_JAMBIERS',
  'FESSIERS',
  'MOLLETS',
  'ADDUCTEURS',
  'ABDUCTEURS',
];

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
  muscles: string[];
  materiels: string[];
  mouvements: string[];
  niveaux: string[];
}

export const AUCUN_FILTRE: Filtres = {
  texte: '',
  muscles: [],
  materiels: [],
  mouvements: [],
  niveaux: [],
};

const VARIANTES_MAX = 8;

export function groupesPour(sexe: Sexe | null): readonly string[] {
  const haut = GROUPES.filter((groupe) => groupe !== 'CARDIO' && !BAS_DU_CORPS.includes(groupe));
  const corps = sexe === 'FEMME' ? [...BAS_DU_CORPS, ...haut] : [...haut, ...BAS_DU_CORPS];
  return [...corps, 'CARDIO'];
}

export function nombreDeFiltres({ muscles, materiels, mouvements, niveaux }: Filtres): number {
  return muscles.length + materiels.length + mouvements.length + niveaux.length;
}

export function estVide(filtres: Filtres): boolean {
  return !filtres.texte.trim() && !nombreDeFiltres(filtres);
}

function accepte(choisis: string[], valeur: string | null): boolean {
  return !choisis.length || (valeur !== null && choisis.includes(valeur));
}

function travaille({ musclePrincipal, mouvement }: ExerciceCatalogue, muscles: string[]): boolean {
  return accepte(muscles, musclePrincipal) || accepte(muscles, mouvement);
}

export function basculer(choisis: string[], valeur: string): string[] {
  return choisis.includes(valeur)
    ? choisis.filter((choisi) => choisi !== valeur)
    : [...choisis, valeur];
}

export function filtrer(
  fiches: Fiche<ExerciceCatalogue>[],
  filtres: Filtres,
): Trouvaille<ExerciceCatalogue>[] {
  const { texte, muscles, materiels, mouvements, niveaux } = filtres;
  return rechercher(
    fiches.filter(
      ({ element }) =>
        travaille(element, muscles) &&
        accepte(materiels, element.typeEquipement) &&
        accepte(mouvements, element.mouvement) &&
        accepte(niveaux, element.difficulte),
    ),
    texte,
  );
}

function seRessemblent(un: ExerciceCatalogue, autre: ExerciceCatalogue): boolean {
  if (un.famille || autre.famille) return un.famille === autre.famille;
  return un.musclePrincipal === autre.musclePrincipal && un.mouvement === autre.mouvement;
}

function ficheDeLOption({ id, varianteDe }: ExerciceCatalogue): number {
  return varianteDe ?? id;
}

export function variantes(
  exercice: ExerciceCatalogue,
  exercices: ExerciceCatalogue[],
): ExerciceCatalogue[] {
  const proches = exercices.filter(
    (autre) => autre.id !== exercice.id && seRessemblent(autre, exercice),
  );
  const fiche = ficheDeLOption(exercice);
  const autresOptions = proches.filter((autre) => ficheDeLOption(autre) === fiche);
  const dejaVus = new Set([exercice.typeEquipement]);
  const autreMateriel = proches.filter(({ typeEquipement }) => {
    if (dejaVus.has(typeEquipement)) return false;
    dejaVus.add(typeEquipement);
    return true;
  });
  return [...new Set([...autresOptions, ...autreMateriel, ...proches])].slice(0, VARIANTES_MAX);
}

export function imageDuMuscle(muscle: string | null): string {
  const connu = muscle !== null && (estUnMuscle(muscle) || muscle === 'CARDIO');
  return `/images/muscles/${connu ? muscle : 'CARDIO'}.webp`;
}
