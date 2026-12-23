import { MuscleSollicite } from '../service/chiron-api';
import { WodType } from './exercise-forms';

export interface WodSpec {
  dureeMin: number;
  mouvements: string[];
  repsParTour: number[];
  annoncesMin: number[];
  muscles: MuscleSollicite[];
}

export const WOD_SPECS: Record<WodType, WodSpec> = {
  CINDY: {
    dureeMin: 20,
    mouvements: ['wod.cindy.pullups', 'wod.cindy.pushups', 'wod.cindy.squats'],
    repsParTour: [5, 10, 15],
    annoncesMin: [15, 10, 5],
    muscles: [
      { muscle: 'DOS', series: 5 },
      { muscle: 'BICEPS', series: 4 },
      { muscle: 'PECTORAUX', series: 5 },
      { muscle: 'TRICEPS', series: 4 },
      { muscle: 'EPAULES', series: 3 },
      { muscle: 'ABDOMINAUX', series: 2 },
      { muscle: 'QUADRICEPS', series: 5 },
      { muscle: 'FESSIERS', series: 4 },
    ],
  },
};

export function wodSpec(type: WodType | null | undefined): WodSpec | null {
  return type ? (WOD_SPECS[type] ?? null) : null;
}
