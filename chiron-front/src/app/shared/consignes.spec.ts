import { describe, expect, it } from 'vitest';
import { consigneParTemps, etapesDeLExecution } from './consignes';

describe('etapesDeLExecution', () => {
  it('suit les lignes quand le texte est découpé', () => {
    expect(etapesDeLExecution('Descends. Freine.\n\n Pousse. ')).toEqual([
      'Descends. Freine.',
      'Pousse.',
    ]);
  });

  it('retombe sur les phrases quand le texte est d’un seul tenant', () => {
    expect(etapesDeLExecution('Descends la barre. Pousse-la.')).toEqual([
      'Descends la barre.',
      'Pousse-la.',
    ]);
  });

  it('ne rend rien d’un texte vide', () => {
    expect(etapesDeLExecution('  ')).toEqual([]);
  });
});

describe('consigneParTemps', () => {
  const DEVELOPPE = [
    'Décroche la barre et amène-la au-dessus de tes épaules, bras tendus.',
    'Inspire et descends-la en deux secondes vers le bas de tes pectoraux.',
    'Touche ta poitrine sans rebond, avant-bras verticaux.',
    'Pousse dans le sol avec tes jambes et remonte la barre en arc, en soufflant.',
  ].join('\n');

  it('choisit la consigne de la descente et celle de la poussée, dans l’ordre du geste', () => {
    expect(consigneParTemps(DEVELOPPE, ['excentrique', 'concentrique'])).toEqual([1, 3]);
    expect(consigneParTemps(DEVELOPPE, ['concentrique', 'excentrique'])).toEqual([3, 1]);
  });

  it('ne prend ni la mise sous tension pour la descente, ni les genoux pour la poussée', () => {
    const souleve =
      'Inspire, bloque le ventre et mets la barre sous tension.\nRepousse le sol.\nTermine debout en soufflant, puis redescends dos plat.';
    const squat =
      'Inspire à fond et descends.\nPousse les genoux dans la direction des orteils.\nRepousse le sol et souffle en haut.';

    expect(consigneParTemps(souleve, ['concentrique', 'excentrique'])).toEqual([1, 2]);
    expect(consigneParTemps(squat, ['excentrique', 'concentrique'])).toEqual([0, 2]);
  });

  it('donne la même consigne aux deux côtés d’un geste alterné', () => {
    const texte = 'Tourne le buste d’un côté en soufflant.\nReviens lentement et change de côté.';

    expect(consigneParTemps(texte, ['concentrique', 'concentrique'])).toEqual([0, 0]);
  });

  it('suit le maintien d’un geste immobile', () => {
    expect(
      consigneParTemps('Décolle les hanches.\nTiens la durée prévue en respirant.', ['tenue']),
    ).toEqual([1]);
  });

  it('montre l’étirement pendant qu’il avance, puis le retour', () => {
    const fente =
      'Serre le fessier de la jambe arrière et rentre le bassin.\nAvance les hanches jusqu’à sentir l’avant de la hanche.\nTiens 20 à 30 secondes, puis change de côté.';
    const enroulement =
      'Rentre le menton et enroule lentement le dos.\nLaisse descendre les mains vers les pieds.\nDéroule depuis le bassin, tête en dernier.';

    expect(consigneParTemps(fente, ['etirement', 'relachement'])).toEqual([1, null]);
    expect(consigneParTemps(enroulement, ['etirement', 'relachement'])).toEqual([0, 2]);
  });

  it('sépare la poussée du relâchement dans un contracté-relâché', () => {
    const texte =
      'Serre les jambes 10 secondes pendant qu’il résiste.\nRelâche en soufflant : il ouvre un peu plus.\nRépète deux à trois fois.';

    expect(consigneParTemps(texte, ['tenue', 'etirement', 'relachement'])).toEqual([0, 1, null]);
  });

  it('distingue la fente de la torsion qui la suit', () => {
    const texte =
      'Recule un pied et descends en fente.\nTourne le buste vers la jambe avant.\nReviens au centre, puis debout, et alterne.';

    expect(
      consigneParTemps(texte, ['excentrique', 'etirement', 'relachement', 'concentrique']),
    ).toEqual([0, 1, 2, 2]);
  });

  it('se tait quand une consigne manque ou quand le geste a plus de deux temps', () => {
    expect(consigneParTemps('Pousse en soufflant.', ['excentrique', 'concentrique'])).toEqual([
      null,
      null,
    ]);
    expect(consigneParTemps('', ['tenue'])).toEqual([null]);
    expect(consigneParTemps(DEVELOPPE, ['explosif', 'explosif', 'passage'])).toEqual([
      null,
      null,
      null,
    ]);
  });
});
