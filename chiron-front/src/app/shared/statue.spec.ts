import { describe, expect, it } from 'vitest';
import { chaleursDeLaSeance, embrasement, posePour } from './statue';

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
