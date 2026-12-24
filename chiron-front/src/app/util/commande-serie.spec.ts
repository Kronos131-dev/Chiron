import { describe, expect, it } from 'vitest';
import { lireCommande } from './commande-serie';

const DERNIERE = { reps: 8, poids: 80 };
const faites = (nombre: number, reps: number, poids: number | null) => ({
  nature: 'faites',
  nombre,
  reps,
  poids,
});

describe('lireCommande', () => {
  it.each([
    ['8 à 80', faites(1, 8, 80)],
    ['8 à 80 kg', faites(1, 8, 80)],
    ['8 à 80kg.', faites(1, 8, 80)],
    ['8 reps à 82,5 kilos', faites(1, 8, 82.5)],
    ['Huit à quatre-vingts', faites(1, 8, 80)],
    ['huit à quatre-vingt-deux et demi', faites(1, 8, 82.5)],
    ['douze à soixante-dix', faites(1, 12, 70)],
    ['six à cent dix', faites(1, 6, 110)],
    ['cinq à cent quatre-vingt-dix-sept', faites(1, 5, 197)],
    ['dix à soixante et onze', faites(1, 10, 71)],
    ["J'ai fait 8 à 80", faites(1, 8, 80)],
    ["Ok, je viens de faire 10 reps à 60, c'est bon", faites(1, 10, 60)],
    ['3 séries de 8 à 80', faites(3, 8, 80)],
    ['trois fois dix à soixante', faites(3, 10, 60)],
    ['3 x 8 à 80 kg', faites(3, 8, 80)],
    ['80 kg pour 8', faites(1, 8, 80)],
    ['80 kilos 8 reps', faites(1, 8, 80)],
    ['12 reps', faites(1, 12, null)],
    ['3 séries de 12', faites(3, 12, null)],
    ['12 à poids du corps', faites(1, 12, 0)],
    ['12 reps au poids du corps', faites(1, 12, 0)],
    ['eight at eighty', faites(1, 8, 80)],
    ['three sets of ten at a hundred', faites(3, 10, 100)],
    ['I did 5 reps at 120', faites(1, 5, 120)],
  ])('reads « %s » without any network', (phrase, attendue) => {
    expect(lireCommande(phrase, null)).toEqual(attendue);
  });

  it.each([
    ['pareil', faites(1, 8, 80)],
    ['La même chose', faites(1, 8, 80)],
    ['pareil mais 7 reps', faites(1, 7, 80)],
    ['same again', faites(1, 8, 80)],
  ])('repeats the last set for « %s »', (phrase, attendue) => {
    expect(lireCommande(phrase, DERNIERE)).toEqual(attendue);
    expect(lireCommande(phrase, null)).toBeNull();
  });

  it.each([
    ["Non, c'était 7 à 80", { nature: 'correction', reps: 7, poids: 80 }],
    ["c'était 7 reps", { nature: 'correction', reps: 7, poids: null }],
    ["en fait c'était 77,5 kg", { nature: 'correction', reps: null, poids: 77.5 }],
    ['Annule', { nature: 'annuler' }],
    ['undo', { nature: 'annuler' }],
  ])('reads the correction « %s »', (phrase, attendue) => {
    expect(lireCommande(phrase, DERNIERE)).toEqual(attendue);
  });

  it.each([
    '8 à 80 au squat',
    'ajoute 8 à 80',
    'il me reste 8 à 80',
    '8 à 80 puis 7 à 80',
    '8 fois 80',
    '3 fois 10',
    'huit dix',
    "c'était 7",
    '80 à 8',
    '8,5 à 80',
    '8 à 800',
    '20 séries de 8 à 80',
    '8 à 80 livres',
    'je mets combien ?',
    'annule la dernière série',
    '8',
    '',
  ])('leaves « %s » to the model', (phrase) => {
    expect(lireCommande(phrase, DERNIERE)).toBeNull();
  });
});
