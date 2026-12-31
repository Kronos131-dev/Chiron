import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ChironApi, ExercicePratique } from './chiron-api';
import { PratiquesService } from './pratiques.service';

describe('PratiquesService', () => {
  const getPratiques = vi.fn();
  let athlete: string;
  let pratiques: PratiquesService;

  beforeEach(() => {
    athlete = 'danae';
    getPratiques.mockReset().mockReturnValue(
      of([
        { definitionId: 7, fois: 12 },
        { definitionId: 3, fois: 4 },
      ]),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: { getPratiques } },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
      ],
    });
    pratiques = TestBed.inject(PratiquesService);
  });

  it("rend les exercices dans l'ordre du serveur, du plus fait au moins fait", () => {
    pratiques.charger();

    expect([...pratiques.fois()]).toEqual([
      [7, 12],
      [3, 4],
    ]);
  });

  it('garde la liste connue quand le réseau tombe', () => {
    pratiques.charger();
    getPratiques.mockReturnValue(throwError(() => new Error('503')));
    pratiques.charger();

    expect(pratiques.fois().size).toBe(2);
  });

  it('ne montre jamais à un athlète les exercices du précédent, même en retard', () => {
    const enRetard = new Subject<ExercicePratique[]>();
    getPratiques.mockReturnValueOnce(enRetard);
    pratiques.charger();
    athlete = 'hector';
    getPratiques.mockReturnValue(of([]));
    pratiques.charger();
    enRetard.next([{ definitionId: 7, fois: 12 }]);

    expect(pratiques.fois().size).toBe(0);
  });
});
