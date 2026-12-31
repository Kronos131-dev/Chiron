import { describe, expect, it } from 'vitest';
import { ExerciceCatalogue } from '../service/chiron-api';
import {
  ACCUEIL,
  Mouvement,
  Rayon,
  aPartDe,
  dejaFaits,
  estLAccueil,
  mouvementsAPart,
  mouvementsDe,
  placeParente,
  rayonsDe,
  sansFamille,
} from './rangement';

function exercice(id: number, surcharge: Partial<ExerciceCatalogue> = {}): ExerciceCatalogue {
  return {
    id,
    nomFr: `Exercice ${id}`,
    nomEn: `Exercise ${id}`,
    alias: [],
    musclePrincipal: 'DOS',
    musclesSecondaires: [],
    typeEquipement: 'MACHINE',
    mouvement: 'TIRAGE',
    difficulte: null,
    unilateral: false,
    photo: true,
    cardioType: null,
    wodType: null,
    famille: 'ROWING',
    varianteDe: null,
    optionFr: null,
    optionEn: null,
    ...surcharge,
  };
}

const MACHINE = exercice(1);
const UN_BRAS = exercice(2, { varianteDe: 1, optionFr: 'Un bras', optionEn: 'One arm' });
const AUTRE_MACHINE = exercice(3);
const BARRE = exercice(4, { typeEquipement: 'BARRE' });
const TRACTION = exercice(5, { famille: 'TRACTION', typeEquipement: 'BARRE_FIXE' });
const LESTEE = exercice(6, { famille: 'TRACTION', typeEquipement: 'BARRE_FIXE' });
const ETIREMENT = exercice(7, { famille: null, mouvement: 'ETIREMENT' });
const SANS_CASE = exercice(8, { famille: null });
const TOUS = [MACHINE, UN_BRAS, AUTRE_MACHINE, BARRE, TRACTION, LESTEE, ETIREMENT, SANS_CASE];

const JAMAIS = new Map<number, number>();

const enBref = (rayons: Rayon[]) =>
  rayons.map(({ materiel, lignes }) => [
    materiel,
    lignes.map((ligne) => [ligne.exercice.id, ligne.options.map(({ id }) => id)]),
  ]);
const familles = (mouvements: Mouvement[]) => mouvements.map(({ famille }) => famille);

describe('rangement', () => {
  it('remonte du mouvement au muscle, puis à l’accueil', () => {
    expect(placeParente({ muscle: 'DOS', famille: 'ROWING' })).toEqual({ muscle: 'DOS' });
    expect(placeParente({ muscle: 'DOS', pratiques: true })).toEqual({ muscle: 'DOS' });
    expect(placeParente({ muscle: 'DOS' })).toEqual(ACCUEIL);
    expect(placeParente({ apart: 'CARDIO' })).toEqual(ACCUEIL);
    expect(estLAccueil({ muscle: undefined, famille: undefined, pratiques: undefined })).toBe(true);
  });

  it("garde l'ordre des exercices les plus faits, et n'en garde que ceux du muscle", () => {
    const parId = new Map(
      [...TOUS, exercice(9, { musclePrincipal: 'BICEPS' })].map((e) => [e.id, e]),
    );
    const pratique = new Map([
      [4, 12],
      [9, 8],
      [404, 6],
      [1, 3],
    ]);

    expect(dejaFaits(parId, pratique).map(({ id }) => id)).toEqual([4, 9, 1]);
    expect(dejaFaits(parId, pratique, 'DOS').map(({ id }) => id)).toEqual([4, 1]);
  });

  it('range un mouvement par matériel, une fiche par machine et ses options dessous', () => {
    expect(enBref(rayonsDe('ROWING', TOUS, JAMAIS))).toEqual([
      [
        'MACHINE',
        [
          [1, [2]],
          [3, []],
        ],
      ],
      ['BARRE', [[4, []]]],
    ]);
  });

  it('remonte le matériel et la fiche que l’athlète utilise, options comprises', () => {
    expect(rayonsDe('ROWING', TOUS, new Map([[4, 2]]))[0].materiel).toBe('BARRE');
    const parMachine = rayonsDe('ROWING', [AUTRE_MACHINE, MACHINE, UN_BRAS], new Map([[2, 5]]));
    expect(enBref(parMachine)[0][1]).toEqual([
      [1, [2]],
      [3, []],
    ]);
  });

  it('montre une option seule quand sa fiche n’est pas dans la liste', () => {
    expect(enBref(rayonsDe('ROWING', [UN_BRAS], JAMAIS))).toEqual([['MACHINE', [[2, []]]]]);
  });

  it('met de côté les mouvements rares du muscle, sauf ceux que l’athlète fait', () => {
    const jamaisFait = mouvementsDe('DOS', TOUS, JAMAIS);
    expect(familles(jamaisFait.courants)).toEqual(['ROWING']);
    expect(familles(jamaisFait.rares)).toEqual(['TRACTION']);

    const dejaFait = mouvementsDe('DOS', TOUS, new Map([[6, 1]]));
    expect(familles(dejaFait.courants)).toEqual(['TRACTION', 'ROWING']);
    expect(dejaFait.courants[0].modele).toBe(LESTEE);
    expect(dejaFait.rares).toEqual([]);
  });

  it('compte les fiches du mouvement, sans compter leurs options', () => {
    expect(mouvementsDe('DOS', TOUS, JAMAIS).courants[0]).toMatchObject({
      nombre: 3,
      materiels: ['MACHINE', 'BARRE'],
    });
  });

  it('ne cache aucun mouvement derrière « plus rares » quand il n’y a que ceux-là', () => {
    const { courants, rares } = mouvementsDe('DOS', [TRACTION, LESTEE], JAMAIS);
    expect(familles(courants)).toEqual(['TRACTION']);
    expect(rares).toEqual([]);
  });

  it('garde à part étirements et cardio, et laisse visible ce qui n’a pas de mouvement', () => {
    expect(mouvementsAPart(TOUS)).toEqual([{ mouvement: 'ETIREMENT', nombre: 1 }]);
    expect(mouvementsAPart(TOUS, 'BICEPS')).toEqual([]);
    expect(aPartDe('ETIREMENT', TOUS, 'DOS')).toEqual([ETIREMENT]);
    expect(sansFamille('DOS', TOUS)).toEqual([SANS_CASE]);
  });
});
