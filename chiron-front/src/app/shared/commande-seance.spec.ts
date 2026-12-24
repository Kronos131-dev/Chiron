import { describe, expect, it } from 'vitest';
import { ActionSeance, ExerciceCatalogue, PassagePrecedent } from '../service/chiron-api';
import { ExercicesConnus, proposer } from './commande-seance';
import { ExerciceForm, SerieForm } from './exercise-forms';

const serie = (id: string, reps: number, poids: number, faite = false): SerieForm => ({
  id,
  reps,
  poids,
  faite,
  degressifs: [],
});
const exercice = (id: string, series: SerieForm[], reste: Partial<ExerciceForm> = {}) => ({
  id,
  nom: id,
  series,
  ...reste,
});
const action = (type: ActionSeance['type'], reste: Partial<ActionSeance> = {}): ActionSeance => ({
  type,
  cible: null,
  avec: null,
  lien: null,
  definitionId: null,
  nom: '',
  serie: null,
  nombre: null,
  poids: null,
  reps: null,
  faite: false,
  douteux: false,
  ...reste,
});
const fiche = (id: number, reste = {}) =>
  ({
    id,
    typeEquipement: 'POULIE',
    cardioType: null,
    wodType: null,
    charges: 1,
    ...reste,
  }) as unknown as ExerciceCatalogue;
const passage = { exercice: { series: Array(3).fill({ poids: 25, reps: 12 }), charges: 1 } };
const CONNUS: ExercicesConnus = new Map([
  [825, { fiche: fiche(825), nom: 'Pushdown', passage: passage as unknown as PassagePrecedent }],
  [746, { fiche: fiche(746), nom: 'Curl poulie', passage: null }],
  [9, { fiche: fiche(9, { cardioType: 'RAMEUR' }), nom: 'Rameur', passage: null }],
]);
const couche = exercice('Couché', [
  serie('a', 8, 100, true),
  serie('b', 8, 100),
  serie('c', 8, 100),
]);
const ecarte = exercice('Écarté', [serie('d', 12, 16)]);
const dips = exercice('Dips', [serie('e', 10, 0)]);
const SEANCE = [couche, ecarte, dips];
const noms = (liste: ExerciceForm[]) => liste.map(({ nom }) => nom);
const lire = ({ series }: ExerciceForm) =>
  series.map(({ reps, poids, faite }) => `${reps}x${poids}${faite ? ' faite' : ''}`);

describe('proposer', () => {
  it('ajoute deux exercices en superset sans toucher au reste', () => {
    const { exercices, changements } = proposer(
      SEANCE,
      [
        action('AJOUTER_EXERCICE', { definitionId: 825 }),
        action('AJOUTER_EXERCICE', { definitionId: 746, avec: 4, lien: 'SUPERSET' }),
      ],
      CONNUS,
    );

    expect(exercices.slice(0, 3)).toEqual(SEANCE);
    expect(noms(exercices.slice(3))).toEqual(['Pushdown', 'Curl poulie']);
    expect(lire(exercices[3])).toEqual(['12x25', '12x25', '12x25']);
    expect(exercices[3].blockId).not.toBeNull();
    expect(exercices[4]).toMatchObject({ blockId: exercices[3].blockId, blockType: 'SUPERSET' });
    expect(changements.map(({ partenaires }) => partenaires)).toEqual([[], ['Pushdown']]);
    expect(changements[0].series).toMatchObject([{ nombre: 3, nature: 'ajout' }]);
  });

  it('place un exercice enchaîné juste après son partenaire', () => {
    const { exercices } = proposer(
      SEANCE,
      [action('AJOUTER_EXERCICE', { definitionId: 746, avec: 1, lien: 'BISET' })],
      CONNUS,
    );

    expect(noms(exercices)).toEqual(['Couché', 'Curl poulie', 'Écarté', 'Dips']);
  });

  it('garde deux supersets dictés ensemble séparés', () => {
    const { exercices } = proposer(
      [...SEANCE, exercice('Tractions', [])],
      [
        action('LIER', { cible: 1, avec: 2, lien: 'SUPERSET' }),
        action('LIER', { cible: 3, avec: 4, lien: 'SUPERSET' }),
      ],
      CONNUS,
    );

    expect(new Set(exercices.map(({ blockId }) => blockId)).size).toBe(2);
  });

  it('remplit la prochaine série à faire, puis en ajoute', () => {
    const { exercices } = proposer(
      SEANCE,
      [action('AJOUTER_SERIES', { cible: 1, nombre: 3, reps: 7, poids: 105, faite: true })],
      CONNUS,
    );

    expect(lire(exercices[0])).toEqual([
      '8x100 faite',
      '7x105 faite',
      '7x105 faite',
      '7x105 faite',
    ]);
  });

  it('ajoute des séries à faire quand elles sont prévues', () => {
    const { exercices } = proposer(
      SEANCE,
      [action('AJOUTER_SERIES', { cible: 2, nombre: 2 })],
      CONNUS,
    );

    expect(lire(exercices[1])).toEqual(['12x16', '12x16', '12x16']);
  });

  it('corrige la dernière série faite sans changer les suivantes', () => {
    const { exercices, changements } = proposer(
      SEANCE,
      [action('CORRIGER_SERIE', { cible: 1, reps: 9, poids: 102.5 })],
      CONNUS,
    );

    expect(lire(exercices[0])).toEqual(['9x102.5 faite', '8x100', '8x100']);
    expect(changements[0].series).toMatchObject([{ rang: 1, avant: { reps: 8 } }]);
  });

  it('garde les rangs dictés quand deux séries sont retirées', () => {
    const { exercices } = proposer(
      SEANCE,
      [
        action('RETIRER_SERIE', { cible: 1, serie: 1 }),
        action('RETIRER_SERIE', { cible: 1, serie: 2 }),
      ],
      CONNUS,
    );

    expect(exercices[0].series.map(({ id }) => id)).toEqual(['c']);
  });

  it('retire la dernière série de la liste, pas une série déjà faite', () => {
    const { exercices } = proposer(SEANCE, [action('RETIRER_SERIE', { cible: 1 })], CONNUS);

    expect(exercices[0].series.map(({ id }) => id)).toEqual(['a', 'b']);
  });

  it('remplace un exercice à la même place, dans le même superset', () => {
    const lies = SEANCE.map((e, i) =>
      i ? { ...e, blockId: 5, blockType: 'SUPERSET' as const } : e,
    );
    const { exercices, changements } = proposer(
      lies,
      [action('RETIRER_EXERCICE', { cible: 2 }), action('AJOUTER_EXERCICE', { definitionId: 746 })],
      CONNUS,
    );

    expect(noms(exercices)).toEqual(['Couché', 'Curl poulie', 'Dips']);
    expect(exercices[1].blockId).toBe(5);
    expect(changements.map(({ nature }) => nature)).toEqual(['retrait', 'ajout', 'modification']);
  });

  it('sépare un superset', () => {
    const lies = SEANCE.map((e) => ({ ...e, blockId: 5, blockType: 'SUPERSET' as const }));
    const { exercices, changements } = proposer(lies, [action('DELIER', { cible: 1 })], CONNUS);

    expect(exercices.every(({ blockId }) => blockId === null)).toBe(true);
    expect(changements.every(({ delie }) => delie)).toBe(true);
  });

  it('garde un exercice inconnu comme exercice libre', () => {
    const { exercices } = proposer(
      [],
      [action('AJOUTER_EXERCICE', { nom: 'Tour du parc', nombre: 2, reps: 5, faite: true })],
      CONNUS,
    );

    expect(exercices[0]).toMatchObject({ nom: 'Tour du parc', definitionId: undefined });
    expect(lire(exercices[0]).filter((s) => s.endsWith('faite'))).toHaveLength(2);
  });

  it("n'invente ni poids ni répétitions sur du cardio", () => {
    const { exercices } = proposer(
      [],
      [action('AJOUTER_EXERCICE', { definitionId: 9, nombre: 5, faite: true })],
      CONNUS,
    );

    expect(exercices[0].series).toHaveLength(1);
    expect(exercices[0].series[0].faite).toBeUndefined();
  });

  it('ne propose rien quand rien ne change', () => {
    expect(proposer(SEANCE, [action('DELIER', { cible: 1 })], CONNUS).changements).toEqual([]);
  });
});
