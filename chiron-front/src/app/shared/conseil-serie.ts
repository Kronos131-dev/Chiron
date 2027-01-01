import { PassagePrecedent } from '../service/chiron-api';
import { pasDeCharge } from './charge';
import { ExerciceForm, SerieForm } from './exercise-forms';
import { FicheDeCharge, chargesDe, facteur, poidsPourReps, unRepMax } from './soulevement';

export interface ConseilDeSerie {
  raison: 'reussi' | 'facile' | 'dur' | 'salle';
  repsFaites: number;
  poids: number;
  reps: number;
}

const ECART_PARLANT = 2;
const VARIATION_MAX = 0.1;
const REPS_POUR_MONTER = 8;
const REPS_RECALCULABLES = 12;

type Contexte = {
  exercice: ExerciceForm;
  serie: SerieForm | undefined;
  fiche: FicheDeCharge | null;
  passage: PassagePrecedent | null;
  chargeDAilleurs?: boolean;
  suitUnModele: boolean;
};

// WHY: calculé sur le téléphone, sans réseau ni modèle : c'est entre deux séries, souvent en
// sous-sol, qu'on en a besoin. Le coach vocal reçoit ce conseil et le répète, pour ne jamais dire
// autre chose que l'écran.
export function conseillerLaSerie(contexte: Contexte): ConseilDeSerie | null {
  const { exercice, serie } = contexte;
  if (!serie?.poids || !serie.reps || serie.faite || !chargesDe(exercice)) return null;
  const faites = exercice.series.filter(({ faite, reps, poids }) => faite && reps && poids);
  return faites.length
    ? selonLaSerieFaite(contexte, serie, faites.at(-1)!)
    : selonLaDerniereFois(contexte, serie);
}

function selonLaSerieFaite(
  { fiche }: Contexte,
  { poids, reps }: SerieForm,
  faite: SerieForm,
): ConseilDeSerie | null {
  const ecart = faite.reps! - reps!;
  if (faite.poids !== poids || Math.abs(ecart) < ECART_PARLANT) return null;
  if (reps! > REPS_RECALCULABLES) return null;
  const ideale = poidsPourReps(unRepMax(faite), reps!);
  const pas = pasDeCharge(fiche?.typeEquipement ?? null);
  const visee =
    ecart > 0
      ? Math.min(ideale, poids! * (1 + VARIATION_MAX))
      : Math.max(ideale, poids! * (1 - VARIATION_MAX));
  const crans = Math.max(1, Math.round(Math.abs(visee - poids!) / pas));
  const conseille = poids! + Math.sign(ecart) * crans * pas;
  if (conseille <= 0) return null;
  return {
    raison: ecart > 0 ? 'facile' : 'dur',
    repsFaites: faite.reps!,
    poids: conseille,
    reps: reps!,
  };
}

function selonLaDerniereFois(
  { exercice, fiche, passage, chargeDAilleurs, suitUnModele }: Contexte,
  { poids, reps }: SerieForm,
): ConseilDeSerie | null {
  const series = passage?.exercice.series ?? [];
  const reference = series[0];
  if (!reference?.poids || facteur(passage!.exercice) !== facteur(exercice)) return null;
  const repsFaites = Math.min(...series.map((serie) => serie.reps ?? 0));
  if (chargeDAilleurs && Math.abs(poids! - reference.poids) > reference.poids * VARIATION_MAX) {
    return { raison: 'salle', repsFaites, poids: reference.poids, reps: reps! };
  }
  const reussi =
    series.every((serie) => serie.poids === reference.poids) &&
    repsFaites >= reps! &&
    (suitUnModele || repsFaites >= REPS_POUR_MONTER);
  if (!reussi || reference.poids < poids!) return null;
  return {
    raison: 'reussi',
    repsFaites,
    poids: reference.poids + pasDeCharge(fiche?.typeEquipement ?? null),
    reps: reps!,
  };
}
