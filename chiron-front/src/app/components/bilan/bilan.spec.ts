import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../service/chiron-api';
import { DiscussionService } from '../../service/discussion.service';
import { bilanVide } from '../../shared/bilan-hebdo.exemple';
import { Bilan } from './bilan';

describe('Bilan', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let discussion: Record<string, ReturnType<typeof vi.fn>>;
  let fixture: ComponentFixture<Bilan>;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.useFakeTimers({ now: new Date('2026-12-24T10:00:00') });
    const semaine = bilanVide();
    semaine.entrainement = {
      ...semaine.entrainement,
      seances: 3,
      series: 24,
      minutes: 1195,
      seriesParMuscle: { DOS: 8 },
      records: [
        { exercice: 'Squat à la barre', reps: 8, poids: 107.5 },
        { exercice: 'Tractions', reps: 1, poids: 0 },
      ],
    };
    const precedente = bilanVide('2026-12-07');
    precedente.entrainement.seances = 4;
    api = { getBilanHebdo: vi.fn(() => of({ semaine, precedente })) };
    discussion = { ouvrir: vi.fn(), nouvelle: vi.fn(), envoyer: vi.fn() };
  });

  afterEach(() => vi.useRealTimers());

  function ouvrir(parametres: Record<string, string> = {}): HTMLElement {
    TestBed.configureTestingModule({
      imports: [Bilan],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DiscussionService, useValue: discussion },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(parametres) } },
        },
      ],
    });
    fixture = TestBed.createComponent(Bilan);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const lire = (element: HTMLElement) => element.textContent!.replace(/\s+/g, ' ');
  const bouton = (element: HTMLElement, nom: string) =>
    Array.from(element.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === nom || b.textContent?.trim() === nom,
    )!;

  it('ouvre la dernière semaine finie, avec ses écarts et ses records', () => {
    const texte = lire(ouvrir());

    expect(api['getBilanHebdo']).toHaveBeenCalledWith('2026-12-14');
    expect(texte).toContain('14–20 décembre');
    expect(texte).toMatch(/3 Écart avec la semaine d’avant : -1/);
    expect(texte).toContain('1 195');
    expect(texte).toContain('8 à 107,5 kg');
    expect(texte).toContain('1 rep');
  });

  it('remonte dans le temps mais ne va pas plus loin que la dernière semaine finie', () => {
    const element = ouvrir({ semaine: '2027-01-15' });
    expect(api['getBilanHebdo']).toHaveBeenLastCalledWith('2026-12-14');
    expect(bouton(element, 'Semaine suivante').disabled).toBe(true);

    bouton(element, 'Semaine précédente').click();
    fixture.detectChanges();

    expect(api['getBilanHebdo']).toHaveBeenLastCalledWith('2026-12-07');
    expect(bouton(element, 'Semaine suivante').disabled).toBe(false);
  });

  it('suit la semaine de la notification et ignore une adresse abîmée', () => {
    ouvrir({ semaine: '2026-12-02' });
    expect(api['getBilanHebdo']).toHaveBeenCalledWith('2026-11-30');

    TestBed.resetTestingModule();
    ouvrir({ semaine: 'hier' });
    expect(api['getBilanHebdo']).toHaveBeenLastCalledWith('2026-12-14');
  });

  it('confie la semaine au coach dans une nouvelle conversation', () => {
    const element = ouvrir();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    bouton(element, 'En parler avec Chiron').click();

    expect(discussion['nouvelle']).toHaveBeenCalled();
    expect(discussion['envoyer'].mock.calls[0][0]).toMatch(/14–20\sdécembre/);
    expect(naviguer).toHaveBeenCalledWith(['/chat']);
  });

  it('dit quand la semaine est vide ou introuvable', () => {
    api['getBilanHebdo'].mockReturnValueOnce(of({ semaine: bilanVide(), precedente: bilanVide() }));
    const element = ouvrir();
    expect(lire(element)).toContain('Rien de noté cette semaine-là');
    expect(bouton(element, 'En parler avec Chiron')).toBeUndefined();

    api['getBilanHebdo'].mockReturnValueOnce(throwError(() => new Error()));
    bouton(element, 'Semaine précédente').click();
    fixture.detectChanges();
    expect(lire(element)).toContain("Ce bilan n'a pas pu être chargé.");
  });
});
