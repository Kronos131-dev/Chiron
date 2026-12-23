import { describe, expect, it } from 'vitest';
import { ExerciceForm, SerieForm } from './exercise-forms';
import {
  ajouterSerie,
  etapeDansLeBloc,
  exerciceSuivant,
  reglerSerie,
  seulementCeQuiEstFait,
} from './seance-active';

function serie(id: string, poids: number, faite = false): SerieForm {
  return { id, poids, reps: 8, degressifs: [], faite };
}

function exercice(id: string, series: SerieForm[], blockId: number | null = null): ExerciceForm {
  return { id, nom: id, series, blockId };
}

describe('séance active', () => {
  it('reporte une nouvelle charge sur les séries suivantes qui avaient la même', () => {
    const squat = exercice('squat', [
      serie('a', 80, true),
      serie('b', 80),
      serie('c', 80),
      serie('d', 60),
    ]);

    const { series } = reglerSerie(squat, 'b', { poids: 85 });

    expect(series.map(({ poids }) => poids)).toEqual([80, 85, 85, 60]);
  });

  it('changer les répétitions ne touche que la série visée', () => {
    const squat = exercice('squat', [serie('a', 80), serie('b', 80)]);

    expect(reglerSerie(squat, 'a', { reps: 5 }).series.map(({ reps }) => reps)).toEqual([5, 8]);
  });

  it('une série ajoutée reprend la charge et les répétitions de la dernière', () => {
    const { series } = ajouterSerie(exercice('squat', [serie('a', 80, true)]));

    expect(series[1]).toMatchObject({ poids: 80, reps: 8 });
    expect(series[1].faite).toBeUndefined();
  });

  describe('superset', () => {
    it('passe au partenaire sans repos, puis repose une fois le tour bouclé', () => {
      const curl = exercice('curl', [serie('a', 14, true), serie('b', 14)], 1);
      const dips = exercice('dips', [serie('c', 0), serie('d', 0)], 1);

      const milieu = etapeDansLeBloc([curl, dips], curl);
      expect(milieu.etape?.exercice.id).toBe('dips');
      expect(milieu.repos).toBe(false);

      const dipsFait = exercice('dips', [serie('c', 0, true), serie('d', 0)], 1);
      const tourFini = etapeDansLeBloc([curl, dipsFait], dipsFait);
      expect(tourFini.etape?.exercice.id).toBe('curl');
      expect(tourFini.repos).toBe(true);
    });

    it('reste sur le partenaire quand les séries sont inégales', () => {
      const curl = exercice('curl', [serie('a', 14, true)], 1);
      const dips = exercice('dips', [serie('c', 0, true), serie('d', 0)], 1);

      expect(etapeDansLeBloc([curl, dips], dips).etape?.serie.id).toBe('d');
    });
  });

  it("propose l'exercice suivant, en revenant à ceux qui ont été sautés", () => {
    const saute = exercice('sauté', [serie('a', 10)]);
    const fait = exercice('fait', [serie('b', 10, true)]);

    expect(exerciceSuivant([saute, fait], fait)?.id).toBe('sauté');
    expect(exerciceSuivant([fait], fait)).toBeNull();
  });

  it('ne garde que ce qui est fait, et écarte les exercices non commencés', () => {
    const garde = seulementCeQuiEstFait([
      exercice('squat', [serie('a', 80, true), serie('b', 80)]),
      exercice('curl', [serie('c', 14)]),
    ]);

    expect(garde.map(({ nom, series }) => [nom, series.length])).toEqual([['squat', 1]]);
  });
});
