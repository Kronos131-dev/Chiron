import {
  ExerciceCatalogue,
  ExerciceDefinitionDto,
  ExerciceEnregistre,
  MuscleSollicite,
} from '../service/chiron-api';
import { REPS_DE_DEPART, poidsDeDepart } from './charge';
import {
  BlockType,
  DegressifForm,
  ExerciceForm,
  SerieForm,
  makeEmptyExercice,
  makeSerieFor,
  pourUneAutreSeance,
  seriesFromDto,
} from './exercise-forms';

export interface ListeModifiable {
  exercices(): ExerciceForm[];
  changer(id: ExerciceForm['id'], changement: Partial<ExerciceForm>): void;
  deplacer(depuis: number, vers: number): void;
  lierAuSuivant(id: ExerciceForm['id'], type: BlockType): void;
  delier(blocId: number): void;
  retirer(id: ExerciceForm['id']): void;
}

const PART_D_UN_MUSCLE_SECONDAIRE = 0.5;

export interface Etape {
  exercice: ExerciceForm;
  serie: SerieForm;
}

export function modifierExercice(
  exercices: ExerciceForm[],
  id: ExerciceForm['id'],
  changer: (exercice: ExerciceForm) => ExerciceForm,
): ExerciceForm[] {
  return exercices.map((exercice) => (exercice.id === id ? changer(exercice) : exercice));
}

export function reglerSerie(
  exercice: ExerciceForm,
  id: SerieForm['id'],
  changement: Partial<SerieForm>,
): ExerciceForm {
  const rang = exercice.series.findIndex((serie) => serie.id === id);
  const avant = exercice.series[rang];
  if (!avant) return exercice;
  const suitLaCharge = (serie: SerieForm, autre: number) =>
    changement.poids !== undefined && autre > rang && !serie.faite && serie.poids === avant.poids;
  return {
    ...exercice,
    series: exercice.series.map((serie, autre) => {
      if (autre === rang) return { ...serie, ...changement };
      return suitLaCharge(serie, autre) ? { ...serie, poids: changement.poids! } : serie;
    }),
  };
}

export function ajouterSerie(exercice: ExerciceForm): ExerciceForm {
  const derniere = exercice.series.at(-1);
  const nouvelle = makeSerieFor(exercice.cardioType, exercice.wodType);
  const reprise = derniere ? { poids: derniere.poids, reps: derniere.reps } : {};
  return { ...exercice, series: [...exercice.series, { ...nouvelle, ...reprise }] };
}

export function retirerSerie(exercice: ExerciceForm, id: SerieForm['id']): ExerciceForm {
  return { ...exercice, series: exercice.series.filter((serie) => serie.id !== id) };
}

export function reglerDegressifs(
  exercice: ExerciceForm,
  id: SerieForm['id'],
  changer: (degressifs: DegressifForm[]) => DegressifForm[],
): ExerciceForm {
  return {
    ...exercice,
    series: exercice.series.map((serie) =>
      serie.id === id ? { ...serie, degressifs: changer(serie.degressifs) } : serie,
    ),
  };
}

export function seriesFaites({ series }: ExerciceForm): number {
  return series.filter(({ faite }) => faite).length;
}

export function estFini(exercice: ExerciceForm): boolean {
  return exercice.series.length > 0 && exercice.series.every(({ faite }) => faite);
}

export function premiereAFaire(exercice: ExerciceForm): SerieForm | null {
  return exercice.series.find(({ faite }) => !faite) ?? null;
}

export function bloc(exercices: ExerciceForm[], exercice: ExerciceForm): ExerciceForm[] {
  if (exercice.blockId == null) return [exercice];
  return exercices.filter(({ blockId }) => blockId === exercice.blockId);
}

export function etapeDansLeBloc(
  exercices: ExerciceForm[],
  exercice: ExerciceForm,
): { etape: Etape | null; repos: boolean } {
  const restants = bloc(exercices, exercice).filter((membre) => !estFini(membre));
  const prochain = restants.reduce<ExerciceForm | null>(
    (choisi, membre) =>
      choisi === null || seriesFaites(membre) < seriesFaites(choisi) ? membre : choisi,
    null,
  );
  if (!prochain) return { etape: null, repos: true };
  const memeTour = prochain.id !== exercice.id && seriesFaites(prochain) < seriesFaites(exercice);
  return {
    etape: { exercice: prochain, serie: premiereAFaire(prochain)! },
    repos: !memeTour,
  };
}

export function exerciceSuivant(
  exercices: ExerciceForm[],
  exercice: ExerciceForm,
): ExerciceForm | null {
  const rang = exercices.findIndex(({ id }) => id === exercice.id);
  const dansLOrdre = [...exercices.slice(rang + 1), ...exercices.slice(0, rang)];
  return dansLOrdre.find((autre) => !estFini(autre)) ?? null;
}

export function seulementCeQuiEstFait(exercices: ExerciceForm[]): ExerciceForm[] {
  return exercices
    .map((exercice) => ({ ...exercice, series: exercice.series.filter(({ faite }) => faite) }))
    .filter(({ series }) => series.length);
}

export function deplacer<T>(liste: T[], depuis: number, vers: number): T[] {
  const suivante = [...liste];
  const [element] = suivante.splice(depuis, 1);
  suivante.splice(vers, 0, element);
  return suivante;
}

export function nouvelExercice(
  definition: Pick<
    ExerciceDefinitionDto,
    'id' | 'cardioType' | 'wodType' | 'typeEquipement' | 'unilateral' | 'charges'
  >,
  nom: string,
): ExerciceForm {
  const exercice = makeEmptyExercice(
    nom,
    definition.id,
    definition.cardioType as ExerciceForm['cardioType'],
    definition.wodType as ExerciceForm['wodType'],
  );
  if (exercice.cardioType || exercice.wodType) return exercice;
  return {
    ...avecUnePremiereSerie(exercice, definition.typeEquipement),
    unilateral: definition.unilateral ?? false,
    charges: definition.charges ?? 1,
  };
}

export function commeLaDerniereFois(
  exercice: ExerciceForm,
  { series, unilateral, charges }: ExerciceEnregistre,
): ExerciceForm {
  if (!series?.length) return exercice;
  return {
    ...exercice,
    unilateral,
    charges: charges ?? exercice.charges,
    series: seriesFromDto(series).map(pourUneAutreSeance),
  };
}

export function avecUnePremiereSerie(
  exercice: ExerciceForm,
  materiel: string | null,
): ExerciceForm {
  const [premiere, ...autres] = exercice.series;
  return {
    ...exercice,
    series: [{ ...premiere, poids: poidsDeDepart(materiel), reps: REPS_DE_DEPART }, ...autres],
  };
}

export function sansBlocSolitaire(exercices: ExerciceForm[]): ExerciceForm[] {
  return exercices.map((exercice, rang) => {
    if (exercice.blockId == null) return exercice;
    const voisins = [exercices[rang - 1], exercices[rang + 1]];
    const enchaine = voisins.some((voisin) => voisin?.blockId === exercice.blockId);
    return enchaine ? exercice : { ...exercice, blockId: null, blockType: null };
  });
}

export function lierAuSuivant(
  exercices: ExerciceForm[],
  id: ExerciceForm['id'],
  blockType: BlockType,
): ExerciceForm[] {
  const rang = exercices.findIndex((exercice) => exercice.id === id);
  const suivant = exercices[rang + 1];
  if (!suivant) return exercices;
  const blockId = exercices[rang].blockId ?? suivant.blockId ?? nouveauBloc(exercices);
  const fusionnes = [exercices[rang].blockId, suivant.blockId].filter((bloc) => bloc != null);
  return exercices.map((exercice, i) => {
    const concerne = i === rang || i === rang + 1 || fusionnes.includes(exercice.blockId ?? NaN);
    return concerne ? { ...exercice, blockId, blockType } : exercice;
  });
}

function nouveauBloc(exercices: ExerciceForm[]): number {
  return Math.max(Date.now(), ...exercices.map(({ blockId }) => (blockId ?? 0) + 1));
}

export function enchainer(
  exercices: ExerciceForm[],
  unId: ExerciceForm['id'],
  autreId: ExerciceForm['id'],
  blockType: BlockType,
): ExerciceForm[] {
  const [premier, second] = exercices.filter(({ id }) => id === unId || id === autreId);
  if (!second) return exercices;
  const amont = bloc(exercices, premier);
  const aval = bloc(exercices, second).filter((exercice) => !amont.includes(exercice));
  const membres = [...amont, ...aval];
  const blockId = premier.blockId ?? second.blockId ?? nouveauBloc(exercices);
  const debut = exercices.indexOf(amont[0]);
  const reste = (liste: ExerciceForm[]) => liste.filter((exercice) => !membres.includes(exercice));
  return [
    ...reste(exercices.slice(0, debut)),
    ...membres.map((exercice) => ({ ...exercice, blockId, blockType })),
    ...reste(exercices.slice(debut)),
  ];
}

export function placerApresLeBloc(
  exercices: ExerciceForm[],
  exercice: ExerciceForm,
  repere: ExerciceForm['id'],
): ExerciceForm[] {
  const autres = exercices.filter(({ id }) => id !== exercice.id);
  const voisin = autres.find(({ id }) => id === repere);
  if (!voisin) return [...autres, exercice];
  const place = autres.indexOf(bloc(autres, voisin).at(-1)!) + 1;
  return [...autres.slice(0, place), exercice, ...autres.slice(place)];
}

export function delier(exercices: ExerciceForm[], blocId: number): ExerciceForm[] {
  return exercices.map((exercice) =>
    exercice.blockId === blocId ? { ...exercice, blockId: null, blockType: null } : exercice,
  );
}

export function suitLePrecedent(exercices: ExerciceForm[], rang: number): boolean {
  const { blockId } = exercices[rang];
  return blockId != null && exercices[rang - 1]?.blockId === blockId;
}

export function musclesSollicites(
  exercices: ExerciceForm[],
  fiches: ReadonlyMap<number, Pick<ExerciceCatalogue, 'musclePrincipal' | 'musclesSecondaires'>>,
): MuscleSollicite[] {
  const parMuscle = new Map<string, number>();
  const compter = (muscle: string, series: number) =>
    parMuscle.set(muscle, (parMuscle.get(muscle) ?? 0) + series);
  for (const { definitionId, series } of exercices) {
    const fiche = fiches.get(definitionId ?? 0);
    if (!fiche) continue;
    if (fiche.musclePrincipal) compter(fiche.musclePrincipal, series.length);
    for (const muscle of fiche.musclesSecondaires ?? []) {
      compter(muscle, series.length * PART_D_UN_MUSCLE_SECONDAIRE);
    }
  }
  return [...parMuscle]
    .map(([muscle, series]) => ({ muscle, series }))
    .sort((a, b) => b.series - a.series);
}

export function decrireLaSeance(
  exercices: ExerciceForm[],
  affiche: string | null,
  conseil: string | null = null,
): string {
  const lignes = exercices.map(({ nom, series }) => {
    const dites = series.map(
      ({ reps, poids, faite }) => `${reps ?? 0} x ${poids ?? 0} kg ${faite ? 'faite' : 'à faire'}`,
    );
    return `${nom} : ${dites.join(', ')}`;
  });
  const conseils = conseil ? [`Conseil affiché : ${conseil}`] : [];
  return [`Exercice affiché : ${affiche ?? 'aucun'}`, ...lignes, ...conseils].join('\n');
}
