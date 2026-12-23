import { ActionSeance, ExerciceCatalogue, PassagePrecedent } from '../service/chiron-api';
import { ExerciceForm, SerieForm, generateFormId, makeEmptyExercice } from './exercise-forms';
import {
  ajouterSerie,
  avecUnePremiereSerie,
  bloc,
  commeLaDerniereFois,
  delier,
  enchainer,
  modifierExercice,
  nouvelExercice,
  premiereAFaire,
  sansBlocSolitaire,
} from './seance-active';

export interface ExerciceConnu {
  fiche: ExerciceCatalogue;
  nom: string;
  passage: PassagePrecedent | null;
}

export type ExercicesConnus = ReadonlyMap<number, ExerciceConnu>;

export interface LigneDeSeries {
  nature: 'ajout' | 'changement' | 'retrait';
  rang: number;
  nombre: number;
  serie: SerieForm;
  avant: SerieForm | null;
}

export interface Changement {
  nature: 'ajout' | 'modification' | 'retrait';
  exercice: ExerciceForm;
  action: number | null;
  partenaires: string[];
  delie: boolean;
  series: LigneDeSeries[];
}

export interface Proposition {
  exercices: ExerciceForm[];
  changements: Changement[];
}

type Id = ExerciceForm['id'];

export function proposer(
  avant: ExerciceForm[],
  actions: ActionSeance[],
  connus: ExercicesConnus,
): Proposition {
  const { exercices, ajouts } = appliquer(avant, actions, connus);
  return { exercices, changements: comparer(avant, exercices, ajouts) };
}

export function appliquer(
  avant: ExerciceForm[],
  actions: ActionSeance[],
  connus: ExercicesConnus,
): { exercices: ExerciceForm[]; ajouts: Map<Id, number> } {
  const numeros = avant.map(({ id }) => id);
  const exercicesRetires = new Set<Id>();
  const seriesRetirees = new Set<SerieForm['id']>();
  const ajouts = new Map<Id, number>();
  let liste = avant;

  const numero = (rang: number | null | undefined) => numeros[(rang ?? 0) - 1];
  const changer = (id: Id, changement: (exercice: ExerciceForm) => ExerciceForm) =>
    (liste = modifierExercice(liste, id, changement));

  actions.forEach((action, rang) => {
    const cible = numero(action.cible);
    const avec = numero(action.avec);
    const vise = liste.find(({ id }) => id === cible);
    if (action.type === 'AJOUTER_EXERCICE') {
      const nouveau = exerciceDicte(action, connus);
      const precedente = actions[rang - 1];
      const remplace =
        precedente?.type === 'RETIRER_EXERCICE' ? numero(precedente.cible) : undefined;
      numeros.push(nouveau.id);
      ajouts.set(nouveau.id, rang);
      if (action.lien && avec !== undefined) {
        liste = enchainer([...liste, nouveau], avec, nouveau.id, action.lien);
      } else {
        liste =
          remplace === undefined ? [...liste, nouveau] : placerApres(liste, remplace, nouveau);
      }
      return;
    }
    if (!vise) return;
    switch (action.type) {
      case 'AJOUTER_SERIES':
        changer(vise.id, (exercice) => avecSeriesDites(exercice, action));
        break;
      case 'CORRIGER_SERIE': {
        const serie = serieACorriger(vise, action.serie);
        if (serie) changer(vise.id, (exercice) => fixerSerie(exercice, serie.id, valeurs(action)));
        break;
      }
      case 'LIER':
        if (action.lien && avec !== undefined) {
          liste = enchainer(liste, avec, vise.id, action.lien);
        }
        break;
      case 'DELIER':
        if (vise.blockId != null) liste = delier(liste, vise.blockId);
        break;
      case 'RETIRER_EXERCICE':
        exercicesRetires.add(vise.id);
        break;
      case 'RETIRER_SERIE': {
        const restantes = vise.series.filter(({ id }) => !seriesRetirees.has(id));
        const serie = action.serie ? vise.series[action.serie - 1] : restantes.at(-1);
        if (serie) seriesRetirees.add(serie.id);
      }
    }
  });

  const restants = liste
    .filter(({ id }) => !exercicesRetires.has(id))
    .map((exercice) =>
      exercice.series.some(({ id }) => seriesRetirees.has(id))
        ? { ...exercice, series: exercice.series.filter(({ id }) => !seriesRetirees.has(id)) }
        : exercice,
    );
  return { exercices: sansBlocSolitaire(restants), ajouts };
}

function placerApres(liste: ExerciceForm[], id: Id, nouveau: ExerciceForm): ExerciceForm[] {
  return liste.flatMap((exercice) =>
    exercice.id === id
      ? [exercice, { ...nouveau, blockId: exercice.blockId, blockType: exercice.blockType }]
      : [exercice],
  );
}

function exerciceDicte(action: ActionSeance, connus: ExercicesConnus): ExerciceForm {
  const connu = connus.get(action.definitionId ?? 0);
  const vierge = connu
    ? nouvelExercice(connu.fiche, connu.nom)
    : avecUnePremiereSerie(makeEmptyExercice(action.nom, action.definitionId ?? undefined), null);
  const exercice = connu?.passage ? commeLaDerniereFois(vierge, connu.passage.exercice) : vierge;
  if (sansCharge(exercice)) return exercice;
  return action.faite ? avecSeriesDites(exercice, action) : avecSeriesPrevues(exercice, action);
}

function sansCharge({ cardioType, wodType }: ExerciceForm): boolean {
  return !!cardioType || !!wodType;
}

function avecSeriesPrevues(exercice: ExerciceForm, action: ActionSeance): ExerciceForm {
  const modele = exercice.series.at(-1)!;
  const series = Array.from({ length: action.nombre ?? exercice.series.length }, (_, rang) => ({
    ...(exercice.series[rang] ?? { ...modele, id: generateFormId(), degressifs: [] }),
    ...valeurs(action),
  }));
  return { ...exercice, series };
}

function avecSeriesDites(exercice: ExerciceForm, action: ActionSeance): ExerciceForm {
  if (sansCharge(exercice)) return action.faite ? exercice : ajouterSerie(exercice);
  let suite = exercice;
  for (let rang = 0; rang < (action.nombre ?? 1); rang++) {
    if (!action.faite || !premiereAFaire(suite)) suite = ajouterSerie(suite);
    const serie = action.faite ? premiereAFaire(suite)! : suite.series.at(-1)!;
    const reps = action.reps ?? serie.reps;
    suite = fixerSerie(suite, serie.id, {
      ...valeurs(action),
      ...(action.faite && reps ? { faite: true } : {}),
    });
  }
  return suite;
}

function valeurs({ poids, reps }: ActionSeance): Partial<SerieForm> {
  return { ...(poids != null && { poids }), ...(reps != null && { reps }) };
}

function fixerSerie(
  exercice: ExerciceForm,
  id: SerieForm['id'],
  changement: Partial<SerieForm>,
): ExerciceForm {
  return {
    ...exercice,
    series: exercice.series.map((serie) => (serie.id === id ? { ...serie, ...changement } : serie)),
  };
}

function serieACorriger(
  { series }: ExerciceForm,
  rang: number | null | undefined,
): SerieForm | undefined {
  if (rang) return series[rang - 1];
  return series.filter(({ faite }) => faite).at(-1) ?? series.at(-1);
}

function comparer(
  avant: ExerciceForm[],
  apres: ExerciceForm[],
  ajouts: ReadonlyMap<Id, number>,
): Changement[] {
  const restants = new Set(apres.map(({ id }) => id));
  const anciens = new Map(avant.map((exercice) => [exercice.id, exercice]));
  const retraits = avant
    .filter(({ id }) => !restants.has(id))
    .map(
      (exercice): Changement => ({
        nature: 'retrait',
        exercice,
        action: null,
        partenaires: [],
        delie: false,
        series: [],
      }),
    );
  const autres = apres.map((exercice): Changement => {
    const ancien = anciens.get(exercice.id);
    return {
      nature: ancien ? 'modification' : 'ajout',
      exercice,
      action: ajouts.get(exercice.id) ?? null,
      partenaires: nouveauxPartenaires(avant, apres, exercice),
      delie: ancien?.blockId != null && exercice.blockId == null,
      series: sansCharge(exercice) && !ancien ? [] : comparerSeries(ancien?.series ?? [], exercice),
    };
  });
  return [...retraits, ...autres].filter(
    ({ nature, partenaires, delie, series }) =>
      nature !== 'modification' || partenaires.length || delie || series.length,
  );
}

function nouveauxPartenaires(
  avant: ExerciceForm[],
  apres: ExerciceForm[],
  exercice: ExerciceForm,
): string[] {
  if (exercice.blockId == null) return [];
  const membres = bloc(apres, exercice);
  if (membres.at(-1)?.id !== exercice.id) return [];
  const signature = (liste: ExerciceForm[]) =>
    liste.map(({ id, blockType }) => `${id} ${blockType}`).join();
  const ancien = avant.find(({ id }) => id === exercice.id);
  if (ancien?.blockId != null && signature(bloc(avant, ancien)) === signature(membres)) return [];
  return membres.slice(0, -1).map(({ nom }) => nom);
}

function comparerSeries(avant: SerieForm[], { series }: ExerciceForm): LigneDeSeries[] {
  const restantes = new Set(series.map(({ id }) => id));
  const anciennes = new Map(avant.map((serie) => [serie.id, serie]));
  const ligne = (
    nature: LigneDeSeries['nature'],
    rang: number,
    serie: SerieForm,
    ancienne: SerieForm | null = null,
  ): LigneDeSeries => ({ nature, rang: rang + 1, nombre: 1, serie, avant: ancienne });

  const lignes = [
    ...avant.flatMap((serie, rang) =>
      restantes.has(serie.id) ? [] : [ligne('retrait', rang, serie)],
    ),
    ...series.flatMap((serie, rang) => {
      const ancienne = anciennes.get(serie.id);
      if (!ancienne) return [ligne('ajout', rang, serie)];
      return pareilles(ancienne, serie) ? [] : [ligne('changement', rang, serie, ancienne)];
    }),
  ];
  return lignes.reduce<LigneDeSeries[]>((groupes, suivante) => {
    const dernier = groupes.at(-1);
    if (!dernier || !seSuivent(dernier, suivante)) return [...groupes, suivante];
    return [...groupes.slice(0, -1), { ...dernier, nombre: dernier.nombre + 1 }];
  }, []);
}

function seSuivent(groupe: LigneDeSeries, suivante: LigneDeSeries): boolean {
  return (
    groupe.nature === suivante.nature &&
    groupe.rang + groupe.nombre === suivante.rang &&
    pareilles(groupe.serie, suivante.serie) &&
    (!groupe.avant || !suivante.avant || pareilles(groupe.avant, suivante.avant))
  );
}

function pareilles(a: SerieForm, b: SerieForm): boolean {
  return (a.poids ?? 0) === (b.poids ?? 0) && a.reps === b.reps && !!a.faite === !!b.faite;
}
