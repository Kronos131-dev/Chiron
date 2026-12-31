import { describe, expect, it } from 'vitest';
import { ExerciceCatalogue } from '../service/chiron-api';
import { Trouvaille, indexer } from '../util/recherche';
import {
  AUCUN_FILTRE,
  GROUPES,
  basculer,
  estVide,
  filtrer,
  groupesPour,
  imageDuMuscle,
  nombreDeFiltres,
  variantes,
} from './catalogue';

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
const trouves = (trouvailles: Trouvaille<ExerciceCatalogue>[]) =>
  ids(trouvailles.map(({ element }) => element));

describe('catalogue', () => {
  it('montre le bas du corps en premier aux femmes, sans perdre un muscle', () => {
    const groupes = groupesPour('FEMME');

    expect(groupes.slice(0, 7)).toEqual([
      'FESSIERS',
      'QUADRICEPS',
      'ISCHIO_JAMBIERS',
      'ADDUCTEURS',
      'ABDUCTEURS',
      'MOLLETS',
      'PECTORAUX',
    ]);
    expect([...groupes].sort()).toEqual([...GROUPES].sort());
  });

  it("garde l'ordre habituel pour les autres athlètes", () => {
    expect(groupesPour('HOMME')).toEqual(GROUPES);
    expect(groupesPour('AUTRE')).toEqual(GROUPES);
    expect(groupesPour(null)).toEqual(GROUPES);
  });

  it('cumule les filtres de familles différentes et additionne ceux de la même', () => {
    const filtres = { ...AUCUN_FILTRE, muscles: ['PECTORAUX'], materiels: ['HALTERES', 'BARRE'] };

    expect(trouves(filtrer(FICHES, filtres))).toEqual([1, 2, 3]);
    expect(trouves(filtrer(FICHES, { ...filtres, niveaux: ['AVANCE'] }))).toEqual([]);
  });

  it('montre les exercices de chacun des muscles choisis', () => {
    expect(trouves(filtrer(FICHES, { ...AUCUN_FILTRE, muscles: ['DOS'] }))).toEqual([5]);
    expect(trouves(filtrer(FICHES, { ...AUCUN_FILTRE, muscles: ['DOS', 'PECTORAUX'] }))).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('ajoute un muscle au choix, puis le retire', () => {
    expect(basculer(['PECTORAUX'], 'DOS')).toEqual(['PECTORAUX', 'DOS']);
    expect(basculer(['PECTORAUX', 'DOS'], 'PECTORAUX')).toEqual(['DOS']);
  });

  it('compte les muscles parmi les filtres actifs', () => {
    const filtres = { ...AUCUN_FILTRE, muscles: ['DOS', 'BICEPS'], niveaux: ['AVANCE'] };
    expect(nombreDeFiltres(filtres)).toBe(3);
  });

  it('sait quand aucun filtre ne joue', () => {
    expect(estVide(AUCUN_FILTRE)).toBe(true);
    expect(estVide({ ...AUCUN_FILTRE, texte: '  ' })).toBe(true);
    expect(estVide({ ...AUCUN_FILTRE, muscles: ['DOS'] })).toBe(false);
    expect(estVide({ ...AUCUN_FILTRE, mouvements: ['SQUAT'] })).toBe(false);
  });

  it('propose en premier les variantes avec un autre matériel, jamais un autre mouvement', () => {
    expect(ids(variantes(COUCHE, TOUS))).toEqual([2, 4, 3]);
  });

  it('propose les options de la même fiche, puis le reste du mouvement, jamais un autre', () => {
    const rowing = { famille: 'ROWING', musclePrincipal: 'DOS', mouvement: 'TIRAGE' };
    const machine = exercice(10, { ...rowing, typeEquipement: 'MACHINE' });
    const barre = exercice(11, rowing);
    const autreMachine = exercice(12, { ...rowing, typeEquipement: 'MACHINE' });
    const unBras = exercice(13, { ...rowing, typeEquipement: 'MACHINE', varianteDe: 10 });
    const traction = exercice(14, { ...rowing, famille: 'TRACTION' });
    const tous = [machine, barre, autreMachine, unBras, traction, ROWING];

    expect(ids(variantes(machine, tous))).toEqual([13, 11, 12]);
    expect(ids(variantes(unBras, tous))).toEqual([10, 11, 12]);
  });

  it('retombe sur une image neutre pour un muscle inconnu', () => {
    expect(imageDuMuscle('DOS')).toBe('/images/muscles/DOS.webp');
    expect(imageDuMuscle(null)).toBe('/images/muscles/CARDIO.webp');
  });
});
