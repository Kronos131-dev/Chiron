import { ExerciceDemontrable, demonstrationDe } from '../../../shared/gestes';
import { MusclesVises, chaleursDeLExercice } from '../../../shared/statue';
import { Atelier } from './atelier';
import { MOUVEMENTS } from './mouvements';

const FORMAT = 'image/webp';
const QUALITE = 0.86;

export type ExerciceAPhotographier = ExerciceDemontrable & MusclesVises;

export class Studio {
  private readonly toile = document.createElement('canvas');
  private atelier: Promise<Atelier> | null = null;

  async photographier(exercice: ExerciceAPhotographier, cote: number): Promise<Blob | null> {
    const demonstration = demonstrationDe(exercice);
    if (!demonstration) return null;
    this.atelier ??= Atelier.ouvrir(this.toile);
    const atelier = await this.atelier;
    atelier.photographier(
      MOUVEMENTS[demonstration.geste],
      demonstration.charge,
      chaleursDeLExercice(exercice),
      cote,
    );
    return new Promise((livrer) => this.toile.toBlob(livrer, FORMAT, QUALITE));
  }

  fermer(): void {
    void this.atelier?.then((atelier) => atelier.fermer()).catch(() => undefined);
    this.atelier = null;
  }
}
