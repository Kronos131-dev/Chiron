import { describe, expect, it } from 'vitest';
import catalogue from '../../../scripts/poses/catalogue.json';
import { demonstrationDe } from './gestes';
import { chaleursDeLExercice, chaleursDeLaSeance, embrasement, posePour } from './statue';

describe('statue', () => {
  it('chauffe à fond le muscle le plus sollicité et garde tiède le plus léger', () => {
    const chaleurs = chaleursDeLaSeance([
      { muscle: 'PECTORAUX', series: 8 },
      { muscle: 'TRICEPS', series: 1 },
      { muscle: 'INCONNU', series: 20 },
    ]);

    expect(chaleurs.PECTORAUX).toBe(1);
    expect(chaleurs.TRICEPS).toBeGreaterThan(0.25);
    expect(Object.keys(chaleurs)).toHaveLength(2);
  });

  it('traduit un cardio en jambes chaudes', () => {
    expect(posePour(chaleursDeLaSeance([{ muscle: 'CARDIO', series: 1 }]))).toBe('jambes');
  });

  it('allume au moins un muscle à fond pour chaque exercice qui a un geste', () => {
    const froids = catalogue
      .filter((exercice) => demonstrationDe(exercice))
      .filter((exercice) => !Object.values(chaleursDeLExercice(exercice)).includes(1))
      .map(({ nomEn }) => nomEn);

    expect(froids).toEqual([]);
  });

  it('allume le haut et le bas du corps pour Cindy', () => {
    const cindy = catalogue.find(({ nomEn }) => nomEn === 'Cindy')!;

    expect(chaleursDeLExercice(cindy)).toMatchObject({ DOS: 1, PECTORAUX: 1, QUADRICEPS: 1 });
  });

  it('garde les muscles de la fiche quand elle en donne', () => {
    const chaleurs = chaleursDeLExercice({
      nomEn: 'Rower',
      musclePrincipal: 'MOLLETS',
      musclesSecondaires: ['CARDIO'],
    });

    expect(chaleurs).toEqual({ MOLLETS: 1 });
  });

  it('choisit la pose qui montre le muscle travaillé', () => {
    expect(posePour({ DOS: 1, BICEPS: 0.4 })).toBe('dos');
    expect(posePour({ PECTORAUX: 1, DOS: 1 })).toBe('buste');
  });

  it("s'embrase muscle après muscle, jusqu'au dernier", () => {
    expect(embrasement(0).EPAULES).toBe(0);
    expect(embrasement(0.3).EPAULES).toBeGreaterThan(embrasement(0.3).QUADRICEPS!);
    expect(Object.values(embrasement(1)).every((chaleur) => chaleur > 0.99)).toBe(true);
  });
});
