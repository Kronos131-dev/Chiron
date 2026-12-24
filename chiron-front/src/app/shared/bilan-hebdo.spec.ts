import { describe, expect, it } from 'vitest';
import { bilanVide } from './bilan-hebdo.exemple';
import { estVide, mesuresDeForme, mesuresDeNutrition, musclesDeLaSemaine } from './bilan-hebdo';

describe('bilan de la semaine', () => {
  it('range les muscles du plus au moins travaillé, ceux d’avant compris', () => {
    const semaine = bilanVide();
    const precedente = bilanVide();
    semaine.entrainement.seriesParMuscle = { DOS: 4, PECTORAUX: 8 };
    precedente.entrainement.seriesParMuscle = { DOS: 16, MOLLETS: 6, BICEPS: 0 };

    expect(musclesDeLaSemaine({ semaine, precedente })).toEqual([
      { muscle: 'PECTORAUX', series: 8, avant: 0, part: 50, partAvant: 0 },
      { muscle: 'DOS', series: 4, avant: 16, part: 25, partAvant: 100 },
      { muscle: 'MOLLETS', series: 0, avant: 6, part: 0, partAvant: 37.5 },
    ]);
  });

  it('compare ce qui s’affiche et tait ce qui manque', () => {
    const semaine = bilanVide();
    const precedente = bilanVide();
    semaine.poidsKg = 81.26;
    precedente.poidsKg = 81.44;
    semaine.nutrition = { ...semaine.nutrition, joursNotes: 5, kcal: 2487.6, cibleKcal: 2600 };
    semaine.forme.sommeilHeures = 7.04;
    precedente.forme.sommeilHeures = 7;

    expect(mesuresDeNutrition({ semaine, precedente })).toEqual([
      { cle: 'bilan.kcal', valeur: 2488, ecart: null, cible: 2600, decimales: 0 },
      { cle: 'bilan.joursNotes', valeur: 5, ecart: null, cible: null, decimales: 0 },
      { cle: 'bilan.poids', valeur: 81.3, ecart: -0.1, cible: null, decimales: 1 },
    ]);
    expect(mesuresDeForme({ semaine, precedente })).toEqual([
      { cle: 'bilan.sommeil', valeur: 7, ecart: 0, cible: null, decimales: 1 },
    ]);
  });

  it('reconnaît une semaine sans rien', () => {
    expect(estVide(bilanVide())).toBe(true);
    expect(estVide({ ...bilanVide(), poidsKg: 80 })).toBe(false);
  });
});
