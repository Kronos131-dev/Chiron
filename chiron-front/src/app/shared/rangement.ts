import { ExerciceCatalogue } from '../service/chiron-api';

export const MOUVEMENTS_A_PART = ['ETIREMENT', 'MOBILITE', 'CARDIO', 'EXPLOSIF'] as const;

const EXERCICES_D_UN_MOUVEMENT_COURANT = 3;

export interface Place {
  muscle?: string;
  famille?: string;
  apart?: string;
  pratiques?: boolean;
}

export const ACCUEIL: Place = {};

export type Pratique = ReadonlyMap<number, number>;

export interface Ligne {
  exercice: ExerciceCatalogue;
  options: ExerciceCatalogue[];
  autreNom?: string | null;
}

export interface Rayon {
  materiel: string;
  lignes: Ligne[];
}

export interface Mouvement {
  famille: string;
  modele: ExerciceCatalogue;
  nombre: number;
  materiels: string[];
}

export function estLAccueil({ muscle, famille, apart, pratiques }: Place): boolean {
  return !muscle && !famille && !apart && !pratiques;
}

export function placeParente({ muscle, famille, apart, pratiques }: Place): Place {
  return muscle && (famille || apart || pratiques) ? { muscle } : ACCUEIL;
}

export function memePlace(une: Place, autre: Place): boolean {
  return (
    une.muscle === autre.muscle &&
    une.famille === autre.famille &&
    une.apart === autre.apart &&
    !!une.pratiques === !!autre.pratiques
  );
}

export function estAPart({ mouvement }: ExerciceCatalogue): boolean {
  return MOUVEMENTS_A_PART.some((aPart) => aPart === mouvement);
}

export function enLigne(exercice: ExerciceCatalogue): Ligne {
  return { exercice, options: [] };
}

export function selonLaPratique(
  exercices: ExerciceCatalogue[],
  pratique: Pratique,
): ExerciceCatalogue[] {
  return [...exercices].sort((a, b) => foisDe(b, pratique) - foisDe(a, pratique));
}

export function dejaFaits(
  parId: ReadonlyMap<number, ExerciceCatalogue>,
  pratique: Pratique,
  muscle?: string,
): ExerciceCatalogue[] {
  return [...pratique.keys()]
    .flatMap((id) => parId.get(id) ?? [])
    .filter(({ musclePrincipal }) => !muscle || musclePrincipal === muscle);
}

export function rayonsDe(
  famille: string,
  exercices: ExerciceCatalogue[],
  pratique: Pratique,
): Rayon[] {
  const parMateriel = grouper(
    exercices.filter((exercice) => exercice.famille === famille),
    ({ typeEquipement }) => typeEquipement ?? 'AUTRE',
  );
  return [...parMateriel]
    .sort(([, a], [, b]) => total(b, pratique) - total(a, pratique) || b.length - a.length)
    .map(([materiel, duRayon]) => ({ materiel, lignes: regrouper(duRayon, pratique) }));
}

export function mouvementsDe(
  muscle: string,
  exercices: ExerciceCatalogue[],
  pratique: Pratique,
): { courants: Mouvement[]; rares: Mouvement[] } {
  const duMuscle = exercices.filter(({ musclePrincipal }) => musclePrincipal === muscle);
  const familles = [...grouper(duMuscle, ({ famille }) => famille)]
    .map(([famille, membres]) => ({ famille, membres, fois: total(membres, pratique) }))
    .sort((a, b) => b.fois - a.fois || b.membres.length - a.membres.length);
  const estCourante = ({ fois, membres }: (typeof familles)[number]) =>
    fois > 0 || membres.length >= EXERCICES_D_UN_MOUVEMENT_COURANT;
  const presenter = ({ famille, membres }: (typeof familles)[number]): Mouvement => {
    const rayons = rayonsDe(famille, exercices, pratique);
    return {
      famille,
      modele: selonLaPratique(membres, pratique)[0],
      nombre: rayons.reduce((somme, { lignes }) => somme + lignes.length, 0),
      materiels: rayons.map(({ materiel }) => materiel),
    };
  };
  const courantes = familles.filter(estCourante);
  const rares = familles.filter((famille) => !estCourante(famille));
  if (!courantes.length) return { courants: rares.map(presenter), rares: [] };
  return { courants: courantes.map(presenter), rares: rares.map(presenter) };
}

export function mouvementsAPart(
  exercices: ExerciceCatalogue[],
  muscle?: string,
): { mouvement: string; nombre: number }[] {
  return MOUVEMENTS_A_PART.map((mouvement) => ({
    mouvement,
    nombre: aPartDe(mouvement, exercices, muscle).length,
  })).filter(({ nombre }) => nombre > 0);
}

export function aPartDe(
  mouvement: string,
  exercices: ExerciceCatalogue[],
  muscle?: string,
): ExerciceCatalogue[] {
  return exercices.filter(
    (exercice) =>
      exercice.mouvement === mouvement && (!muscle || exercice.musclePrincipal === muscle),
  );
}

export function sansFamille(muscle: string, exercices: ExerciceCatalogue[]): ExerciceCatalogue[] {
  return exercices.filter(
    (exercice) => exercice.musclePrincipal === muscle && !exercice.famille && !estAPart(exercice),
  );
}

function regrouper(exercices: ExerciceCatalogue[], pratique: Pratique): Ligne[] {
  const presents = new Set(exercices.map(({ id }) => id));
  const parFiche = grouper(exercices, ({ id, varianteDe }) =>
    varianteDe && presents.has(varianteDe) ? varianteDe : id,
  );
  return [...parFiche]
    .map(([fiche, membres]) => ({
      exercice: membres.find(({ id }) => id === fiche)!,
      options: membres.filter(({ id }) => id !== fiche),
      fois: Math.max(...membres.map((membre) => foisDe(membre, pratique))),
    }))
    .sort((a, b) => b.fois - a.fois)
    .map(({ exercice, options }) => ({ exercice, options }));
}

function foisDe({ id }: ExerciceCatalogue, pratique: Pratique): number {
  return pratique.get(id) ?? 0;
}

function total(exercices: ExerciceCatalogue[], pratique: Pratique): number {
  return exercices.reduce((somme, exercice) => somme + foisDe(exercice, pratique), 0);
}

function grouper<T extends object, C>(
  elements: T[],
  cle: (element: T) => C | null | undefined,
): Map<C, T[]> {
  const groupes = new Map<C, T[]>();
  for (const element of elements) {
    const valeur = cle(element);
    if (valeur === null || valeur === undefined) continue;
    const groupe = groupes.get(valeur);
    if (groupe) groupe.push(element);
    else groupes.set(valeur, [element]);
  }
  return groupes;
}
