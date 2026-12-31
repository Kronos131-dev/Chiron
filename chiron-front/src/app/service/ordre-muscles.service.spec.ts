import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GROUPES } from '../shared/catalogue';
import { AuthService } from './auth.service';
import { ChironApi, Sexe } from './chiron-api';
import { OrdreMuscles } from './ordre-muscles.service';

describe('OrdreMuscles', () => {
  const getSexe = vi.fn();
  let athlete: string;
  let ordre: OrdreMuscles;

  beforeEach(() => {
    athlete = 'danae';
    getSexe.mockReset().mockReturnValue(of('FEMME'));
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: { getSexe } },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
      ],
    });
    ordre = TestBed.inject(OrdreMuscles);
  });

  it('met le bas du corps en tête pour une femme', () => {
    expect(ordre.groupes()).toEqual(GROUPES);

    ordre.charger();

    expect(ordre.groupes()[0]).toBe('QUADRICEPS');
  });

  it("garde l'ordre connu quand le profil ne répond plus", () => {
    ordre.charger();
    getSexe.mockReturnValue(throwError(() => new Error('503')));
    ordre.charger();

    expect(ordre.groupes()[0]).toBe('QUADRICEPS');
  });

  it("ne montre jamais à un athlète l'ordre du précédent", () => {
    const enRetard = new Subject<Sexe>();
    getSexe.mockReturnValueOnce(enRetard);
    ordre.charger();
    athlete = 'hector';
    getSexe.mockReturnValue(of('HOMME'));
    ordre.charger();
    enRetard.next('FEMME');

    expect(ordre.groupes()).toEqual(GROUPES);
  });
});
