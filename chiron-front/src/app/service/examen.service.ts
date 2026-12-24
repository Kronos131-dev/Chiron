import { Injectable } from '@angular/core';
import type { ExerciceAExaminer, Examen } from '../components/ui/achille/examen/examen';
import { demonstrationDe } from '../shared/gestes';
import { DialogueService } from './dialogue.service';

export interface OptionsDExamen {
  rang?: number;
  disques?: number[] | null;
  depuisLaFiche?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ExamenService {
  constructor(private dialogue: DialogueService) {}

  async ouvrir(exercices: ExerciceAExaminer[], options: OptionsDExamen = {}): Promise<void> {
    const choisi = exercices[options.rang ?? 0];
    const demontrables = exercices.filter((exercice) => demonstrationDe(exercice));
    if (!demontrables.includes(choisi)) return;
    const { ExamenAchille } = await import('../components/ui/achille/examen/examen');
    this.dialogue.ouvrirEnGrand<void, Examen>(ExamenAchille, {
      exercices: demontrables,
      rang: demontrables.indexOf(choisi),
      disques: options.disques ?? null,
      depuisLaFiche: options.depuisLaFiche ?? false,
    });
  }
}
