import { BilanHebdo } from './bilan-hebdo';

export function bilanVide(lundi = '2026-12-14'): BilanHebdo {
  return {
    lundi,
    dernierJour: lundi,
    entrainement: {
      seances: 0,
      series: 0,
      minutes: 0,
      tonnage: 0,
      kilometres: 0,
      seriesParMuscle: {},
      records: [],
    },
    nutrition: {
      joursNotes: 0,
      kcal: null,
      proteines: null,
      cibleKcal: null,
      cibleProteines: null,
    },
    forme: {
      sommeilHeures: null,
      fcRepos: null,
      vfcMs: null,
      pas: null,
      chargeCardio: null,
      energie: null,
      fatigue: null,
      courbatures: null,
    },
    poidsKg: null,
  };
}
