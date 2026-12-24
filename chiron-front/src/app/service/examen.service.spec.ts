import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExerciceAExaminer } from '../components/ui/achille/examen/examen';
import { DialogueService } from './dialogue.service';
import { ExamenService } from './examen.service';

function exercice(id: number, nomEn: string, typeEquipement: string): ExerciceAExaminer {
  return {
    id,
    nomEn,
    typeEquipement,
    nomFr: null,
    mouvement: null,
    musclePrincipal: null,
    musclesSecondaires: [],
  };
}

const COUCHE = exercice(1, 'Barbell Bench Press - Medium Grip', 'BARRE');
const INCONNU = exercice(2, 'Unheard-of Lift', 'BARRE');
const SQUAT = exercice(3, 'Barbell Squat', 'BARRE');

describe('ExamenService', () => {
  const dialogue = { ouvrirEnGrand: vi.fn() };
  let examen: ExamenService;

  beforeEach(() => {
    dialogue.ouvrirEnGrand.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: DialogueService, useValue: dialogue }],
    });
    examen = TestBed.inject(ExamenService);
  });

  it('saute les exercices sans démonstration en gardant celui qu’on a choisi', async () => {
    await examen.ouvrir([COUCHE, INCONNU, SQUAT], { rang: 2, disques: [20] });

    expect(dialogue.ouvrirEnGrand).toHaveBeenCalledWith(expect.anything(), {
      exercices: [COUCHE, SQUAT],
      rang: 1,
      disques: [20],
      depuisLaFiche: false,
    });
  });

  it('n’ouvre rien pour un exercice sans démonstration', async () => {
    await examen.ouvrir([INCONNU]);

    expect(dialogue.ouvrirEnGrand).not.toHaveBeenCalled();
  });
});
