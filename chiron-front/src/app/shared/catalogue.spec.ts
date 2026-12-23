import { describe, expect, it } from 'vitest';
import { ExerciceCatalogue } from '../service/chiron-api';
import { indexer } from '../util/recherche';
import { AUCUN_FILTRE, estVide, filtrer, imageDuMuscle, variantes } from './catalogue';

function exercice(id: number, surcharge: Partial<ExerciceCatalogue> = {}): ExerciceCatalogue {
  return {
    id,
    nomFr: `Exercice ${id}`,
    nomEn: `Exercise ${id}`,
    alias: [],
    musclePrincipal: 'PECTORAUX',
    musclesSecondaires: [],
    typeEquipement: 'BARRE',
    mouvement: 'POUSSEE',
    difficulte: 'DEBUTANT',
    unilateral: false,
    photo: true,
    cardioType: null,
    wodType: null,
    ...surcharge,
  };
}

const COUCHE = exercice(1);
const HALTERES = exercice(2, { typeEquipement: 'HALTERES' });
const INCLINE = exercice(3);
const DIPS = exercice(4, { typeEquipement: 'POIDS_DU_CORPS', difficulte: 'AVANCE' });
const ROWING = exercice(5, { musclePrincipal: 'DOS', mouvement: 'TIRAGE' });
const TOUS = [COUCHE, HALTERES, INCLINE, DIPS, ROWING];
const FICHES = TOUS.map((e) => indexer(e, [e.nomFr!], e.alias));

const ids = (exercices: ExerciceCatalogue[]) => exercices.map(({ id }) => id);

describe('catalogue', () => {
  it('cumule les filtres de familles différentes et additionne ceux de la même', () => {
    const filtres = { ...AUCUN_FILTRE, muscle: 'PECTORAUX', materiels: ['HALTERES', 'BARRE'] };

    expect(ids(filtrer(FICHES, filtres))).toEqual([1, 2, 3]);
    expect(ids(filtrer(FICHES, { ...filtres, niveaux: ['AVANCE'] }))).toEqual([]);
  });

  it('sait quand aucun filtre ne joue', () => {
    expect(estVide(AUCUN_FILTRE)).toBe(true);
    expect(estVide({ ...AUCUN_FILTRE, texte: '  ' })).toBe(true);
    expect(estVide({ ...AUCUN_FILTRE, mouvements: ['SQUAT'] })).toBe(false);
  });

  it('propose en premier les variantes avec un autre matériel, jamais un autre mouvement', () => {
    expect(ids(variantes(COUCHE, TOUS))).toEqual([2, 4, 3]);
  });

  it('retombe sur une image neutre pour un muscle inconnu', () => {
    expect(imageDuMuscle('DOS')).toBe('/images/muscles/DOS.webp');
    expect(imageDuMuscle(null)).toBe('/images/muscles/CARDIO.webp');
  });
});
