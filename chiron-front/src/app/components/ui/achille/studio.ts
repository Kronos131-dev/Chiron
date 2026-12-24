import { Injectable } from '@angular/core';
import { ExerciceDemontrable, demonstrationDe } from '../../../shared/gestes';
import { MusclesVises, chaleursDeLExercice } from '../../../shared/statue';
import { MOUVEMENTS } from './mouvements';
import { Plateau } from './plateau';

const FORMAT = 'image/webp';
const QUALITE = 0.86;

export type ExerciceAPhotographier = ExerciceDemontrable & MusclesVises;

@Injectable({ providedIn: 'root' })
export class Studio {
  constructor(private plateau: Plateau) {}

  async photographier(exercice: ExerciceAPhotographier, cote: number): Promise<Blob | null> {
    const demonstration = demonstrationDe(exercice);
    if (!demonstration) return null;
    const photo = await this.plateau.photographier(
      MOUVEMENTS[demonstration.geste],
      demonstration.charge,
      chaleursDeLExercice(exercice),
      cote,
    );
    return new Promise((livrer) => photo.toBlob(livrer, FORMAT, QUALITE));
  }
}
