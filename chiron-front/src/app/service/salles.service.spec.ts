import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ChironApi, MesSalles, Salle } from './chiron-api';
import { NotificationService } from './notification.service';
import { SallesService } from './salles.service';

const BASIC: Salle = {
  id: 1,
  nom: 'Basic-Fit',
  exercices: [{ definitionId: 7, repere: 'siège 4' }],
  seances: 12,
  derniereFois: '2026-12-20T18:00:00',
};

describe('SallesService', () => {
  let salles: SallesService;
  let athlete = 'alice';
  const api = {
    getSalles: vi.fn(),
    creerSalle: vi.fn(),
    rangerExercice: vi.fn(),
    retirerExercice: vi.fn(),
  };
  const notifications = { erreur: vi.fn() };

  beforeEach(() => {
    athlete = 'alice';
    api.getSalles
      .mockReset()
      .mockReturnValue(of({ salles: [BASIC], seancesSansSalle: 3, habituelle: 1 }));
    api.rangerExercice.mockReset().mockReturnValue(of(BASIC));
    api.retirerExercice.mockReset().mockReturnValue(of(BASIC));
    notifications.erreur.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    salles = TestBed.inject(SallesService);
    salles.charger();
  });

  it('range et retire sans attendre le serveur, en gardant l’ordre', () => {
    salles.ranger(1, 9);
    salles.ranger(1, 7, 'siège 5');

    expect(salles.parId(1)!.exercices).toEqual([
      { definitionId: 7, repere: 'siège 5' },
      { definitionId: 9, repere: null },
    ]);
    expect(api.rangerExercice.mock.calls).toEqual([
      [1, 9, null],
      [1, 7, 'siège 5'],
    ]);

    salles.retirer(1, 9);
    expect(salles.parId(1)!.exercices).toHaveLength(1);
  });

  it('revient à ce que dit le serveur quand l’écriture échoue', () => {
    api.rangerExercice.mockReturnValue(throwError(() => new Error('hors ligne')));

    salles.ranger(1, 9);

    expect(salles.parId(1)!.exercices).toEqual(BASIC.exercices);
    expect(notifications.erreur).toHaveBeenCalledOnce();
  });

  it('part de la salle habituelle plutôt que de la dernière visitée', () => {
    const voyage: Salle = { ...BASIC, id: 2, nom: 'Voyage' };
    api.getSalles.mockReturnValue(
      of({ salles: [voyage, BASIC], seancesSansSalle: 0, habituelle: 1 }),
    );
    salles.charger();
    expect(salles.habituelle()).toBe(BASIC);

    api.getSalles.mockReturnValue(of({ salles: [voyage], seancesSansSalle: 0, habituelle: null }));
    salles.charger();
    expect(salles.habituelle()).toBe(voyage);
  });

  it('oublie les salles du compte précédent', () => {
    const lecture = new Subject<MesSalles>();
    api.getSalles.mockReturnValue(lecture);
    athlete = 'bob';

    salles.charger();

    expect(salles.salles()).toEqual([]);
  });
});
