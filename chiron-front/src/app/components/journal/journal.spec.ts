import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { Journal } from './journal';

const REELLE = { minutes: 60, estimee: false };

const seance = (id: number, titre: string, startTime: string, duree = REELLE) => ({
  id,
  titre,
  startTime,
  endTime: startTime.replace('T18', 'T19'),
  exercices: [{ id, nom: 'Squat', series: [{ poids: 100, reps: 5 }] }],
  duree,
});

describe('Journal', () => {
  let fixture: ComponentFixture<Journal>;
  let page: HTMLElement;
  const api = {
    getProfile: () => EMPTY,
    getCatalogue: () => of([]),
    getHistorique: vi.fn(),
    getActivites: vi.fn(),
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getHistorique
      .mockReset()
      .mockReturnValue(
        of([
          seance(1, 'Ancienne', '2025-12-03T18:00:00'),
          seance(2, 'Jambes', '2026-12-21T18:00:00'),
          seance(3, 'Push', '2026-12-02T18:00:00'),
        ]),
      );
    api.getActivites.mockReset().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [Journal],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
  });

  function ouvrir(mois?: string): void {
    fixture = TestBed.createComponent(Journal);
    fixture.componentRef.setInput('mois', mois);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  const titres = () => [...page.querySelectorAll('li a .sous-titre')].map((t) => t.textContent);

  it('ouvre sur le mois de la dernière séance, la plus récente en tête', () => {
    ouvrir();

    expect(page.querySelector('h2')?.textContent).toContain('décembre 2026');
    expect(titres()).toEqual(['Jambes', 'Push']);
  });

  it('compte une séance oubliée ouverte pour la durée habituelle, et le dit', () => {
    api.getHistorique.mockReturnValue(
      of([
        seance(2, 'Jambes', '2026-12-21T18:00:00', { minutes: 72, estimee: true }),
        seance(3, 'Push', '2026-12-02T18:00:00'),
      ]),
    );
    ouvrir();

    expect(page.textContent).toContain('≈\u00a02\u00a0h\u00a012');
    const lignes = [...page.querySelectorAll('li a')].map((ligne) => ligne.textContent);
    expect(lignes[0]).toContain('≈\u00a01\u00a0h\u00a012');
    expect(lignes[1]).toContain('1\u00a0h\u00a000');
    expect(lignes[1]).not.toContain('≈');
  });

  it("n'y mêle pas le même mois de l'année d'avant", () => {
    ouvrir('2025-12');

    expect(titres()).toEqual(['Ancienne']);
  });

  it("retient le mois dans l'adresse pour y revenir après une séance", () => {
    ouvrir();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.querySelector<HTMLButtonElement>('[aria-label="Mois précédent"]')!.click();

    expect(naviguer).toHaveBeenCalledWith([], {
      queryParams: { mois: '2026-11' },
      replaceUrl: true,
    });
  });

  it('décrit chaque jour entraîné et le relie à sa séance', () => {
    ouvrir();
    const jour = page.querySelector<HTMLButtonElement>(
      '[aria-label="lundi 21 décembre : Jambes"]',
    )!;
    document.body.append(page);
    jour.click();

    expect(document.activeElement?.id).toBe('seance-2');
    page.remove();
  });

  it('ajoute le cœur mesuré par la montre', () => {
    api.getActivites.mockReturnValue(
      of([{ seanceId: 2, fcMoyenne: 131.6, calories: 420, caloriesEstimees: false }]),
    );
    ouvrir();

    expect(page.querySelector('#seance-2')?.textContent).toContain('132\u00a0bpm, 420\u00a0kcal');
  });

  it('propose de réessayer quand le journal ne répond pas', () => {
    api.getHistorique.mockReturnValueOnce(throwError(() => new Error('503')));
    ouvrir();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();

    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Réessayer'))!.click();
    fixture.detectChanges();

    expect(titres()).toHaveLength(2);
  });
});
