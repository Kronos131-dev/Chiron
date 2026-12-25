import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, JournalDuMois } from '../../service/chiron-api';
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
    getJournalDuMois: vi.fn(),
    getActivites: vi.fn(),
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getJournalDuMois.mockReset();
    avoirFait(
      seance(2, 'Jambes', '2026-12-21T18:00:00'),
      seance(3, 'Push', '2026-12-02T18:00:00'),
      seance(1, 'Ancienne', '2025-12-03T18:00:00'),
    );
    api.getActivites.mockReset().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [Journal],
      providers: [provideRouter([]), { provide: ChironApi, useValue: api }],
    });
  });

  function avoirFait(...seances: ReturnType<typeof seance>[]): void {
    const moisDe = ({ startTime }: { startTime: string }) => startTime.slice(0, 7);
    api.getJournalDuMois.mockImplementation(
      (mois = seances.length ? moisDe(seances[0]) : '2026-12') =>
        of<JournalDuMois>({
          mois,
          premierMois: seances.length ? moisDe(seances.at(-1)!) : null,
          seances: seances.filter((faite) => moisDe(faite) === mois),
        }),
    );
  }

  function changerDeMois(mois: string): void {
    fixture.componentRef.setInput('mois', mois);
    fixture.detectChanges();
  }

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
    avoirFait(
      seance(2, 'Jambes', '2026-12-21T18:00:00', { minutes: 72, estimee: true }),
      seance(3, 'Push', '2026-12-02T18:00:00'),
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

  it('ne demande au serveur que le mois affiché', () => {
    ouvrir();
    changerDeMois('2026-11');

    expect(api.getJournalDuMois.mock.calls).toEqual([[undefined], ['2026-11']]);
    expect(page.textContent).toContain('Aucune séance ce mois-ci.');
  });

  it('montre le calendrier du mois demandé sans attendre ses séances', () => {
    ouvrir();
    api.getJournalDuMois.mockReturnValue(NEVER);
    changerDeMois('2026-11');

    expect(page.querySelector('h2')?.textContent).toContain('novembre 2026');
    expect(titres()).toEqual([]);
    expect(page.textContent).not.toContain('Aucune séance ce mois-ci.');
    expect(page.querySelector('dd')?.textContent?.trim()).toBe('–');
  });

  it('garde le calendrier sous la main quand un mois ne répond pas', () => {
    ouvrir();
    api.getJournalDuMois.mockReturnValueOnce(throwError(() => new Error('hors ligne')));
    changerDeMois('2025-12');

    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Mois suivant"]')).not.toBeNull();

    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Réessayer'))!.click();
    fixture.detectChanges();

    expect(titres()).toEqual(['Ancienne']);
  });

  it("s'arrête au mois de la toute première séance", () => {
    ouvrir('2025-12');

    expect(page.querySelector<HTMLButtonElement>('[aria-label="Mois précédent"]')!.disabled).toBe(
      true,
    );
  });

  it('invite à choisir une séance quand le journal est vide', () => {
    avoirFait();
    ouvrir();

    expect(page.textContent).toContain('Aucune séance enregistrée');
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
    api.getJournalDuMois.mockReturnValueOnce(throwError(() => new Error('503')));
    ouvrir();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();

    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Réessayer'))!.click();
    fixture.detectChanges();

    expect(titres()).toHaveLength(2);
  });
});
