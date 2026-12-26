import { MeilleureSerie, PassagePrecedent } from '../service/chiron-api';
import { ExerciceForm, SerieForm } from './exercise-forms';
import { chargesDe, facteur } from './soulevement';

const JOURS_ENCORE_PARLANTS = 60;
const JOUR_EN_MS = 24 * 60 * 60 * 1000;

export interface PassageEnSalle {
  affiche: PassagePrecedent | null;
  depart: PassagePrecedent | null;
  comparable: PassagePrecedent | null;
  ailleurs: boolean;
  derniereSeanceAilleurs: boolean;
  parSalle: boolean;
  mieux: MeilleureSerie | null;
}

// WHY: une même machine ne pèse pas pareil d'une salle à l'autre. Un record ou un conseil de
// progression ne se juge donc que sur place ; la charge d'une autre salle s'affiche, sans rien prouver.
export function passageEnSalle(
  passage: PassagePrecedent | null,
  salleId: number | null,
): PassageEnSalle {
  if (!passage || salleId === null || !passage.parSalle) {
    return {
      affiche: passage,
      depart: passage,
      comparable: passage,
      ailleurs: false,
      derniereSeanceAilleurs: false,
      parSalle: false,
      mieux: null,
    };
  }
  const ici = passage.parSalle.find((autre) => autre.salleId === salleId) ?? null;
  const affiche = ici ?? passage;
  const mieux = passage.mieux ?? null;
  return {
    affiche,
    depart: ici && estRecent(ici) ? ici : passage,
    comparable: ici,
    ailleurs: !ici,
    derniereSeanceAilleurs: passage.salleId !== salleId,
    parSalle: true,
    mieux: mieux && !contient(affiche, mieux) ? mieux : null,
  };
}

// WHY: finir une séance reporte ses charges dans le programme. Après un passage dans une autre
// salle, le programme propose donc la charge de cette autre machine. Seule une charge venue de là se
// remplace : celle que l'athlète a écrite lui-même reste. Et seule une séance récente ici la remplace :
// après deux mois d'absence, la charge de la salle habituelle dit mieux le niveau du moment.
export function avecLesChargesDIci(
  exercice: ExerciceForm,
  passage: PassagePrecedent,
  salleId: number | null,
): ExerciceForm {
  const { parSalle, comparable: ici, depart } = passageEnSalle(passage, salleId);
  if (!parSalle || !ici || depart !== ici) return exercice;
  if (exercice.series.some(({ faite }) => faite)) return exercice;
  if (facteur(ici.exercice) !== facteur(exercice)) return exercice;
  const ailleurs = [passage, ...passage.parSalle!].filter((autre) => autre.salleId !== salleId);
  if (!ailleurs.some((autre) => exercice.series.every(vientDe(autre)))) return exercice;
  return {
    ...exercice,
    series: exercice.series.map((serie, rang) => ({
      ...serie,
      poids: chargeAuRang(ici, rang) ?? serie.poids,
    })),
  };
}

export function avecLaDerniereCharge(
  exercice: ExerciceForm,
  passage: PassagePrecedent,
  salleId: number | null,
): ExerciceForm {
  const { depart } = passageEnSalle(passage, salleId);
  const sansCharge = exercice.series.every(({ faite, poids }) => !faite && !poids);
  if (!depart || !sansCharge || !chargesDe(exercice)) return exercice;
  if (facteur(depart.exercice) !== facteur(exercice)) return exercice;
  return {
    ...exercice,
    series: exercice.series.map((serie, rang) => ({
      ...serie,
      poids: chargeAuRang(depart, rang) || serie.poids,
    })),
  };
}

function estRecent({ quand }: PassagePrecedent): boolean {
  return Date.now() - new Date(quand).getTime() <= JOURS_ENCORE_PARLANTS * JOUR_EN_MS;
}

function vientDe(passage: PassagePrecedent): (serie: SerieForm, rang: number) => boolean {
  return ({ poids }, rang) => !!poids && poids === chargeAuRang(passage, rang);
}

function chargeAuRang({ exercice }: PassagePrecedent, rang: number): number | null {
  const series = exercice.series ?? [];
  return (series[rang] ?? series.at(-1))?.poids ?? null;
}

function contient({ quand, exercice }: PassagePrecedent, mieux: MeilleureSerie): boolean {
  return (
    quand === mieux.quand &&
    !!exercice.series?.some(({ poids, reps }) => poids === mieux.poids && reps === mieux.reps)
  );
}
