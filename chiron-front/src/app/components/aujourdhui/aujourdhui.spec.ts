import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import { ChironApi, PropositionSeance, Semaine } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { LancementSeanceService } from '../../service/lancement-seance.service';
import { Aujourdhui } from './aujourdhui';

const AUJOURD_HUI = '2026-12-22';

function semaine(surcharge: Partial<Semaine> = {}): Semaine {
  return {
    aujourdHui: AUJOURD_HUI,
    frequenceVisee: 4,
    nbSeances: 2,
    tonnage: 12130,
    streakSemaines: 8,
    jours: [{ date: AUJOURD_HUI, tonnage: 0, seances: [] }],
    semainePrecedente: [],
    ...surcharge,
  };
}

function proposition(surcharge: Partial<PropositionSeance> = {}): PropositionSeance {
  return {
    id: 144,
    titre: 'Push',
    nbSeries: 18,
    exercices: [
      {
        nom: 'Développé couché',
        nbSeries: 4,
        repsMin: 6,
        repsMax: 8,
        poidsMax: 82.5,
        dureeMin: 0,
      },
    ],
    muscles: [{ muscle: 'PECTORAUX', series: 8 }],
    derniereFois: null,
    suggeree: true,
    ...surcharge,
  };
}

describe('Aujourdhui', () => {
  let fixture: ComponentFixture<Aujourdhui>;
  const lancement = { commencer: vi.fn(), reprendre: vi.fn(), commencerAvecLeCoach: vi.fn() };
  const dialogue = { ouvrirFeuille: vi.fn() };
  let chironApi: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    [lancement.commencer, lancement.reprendre, dialogue.ouvrirFeuille].forEach((f) =>
      f.mockReset(),
    );
    chironApi = {
      getProfile: vi.fn().mockReturnValue(EMPTY),
      getProfileSetup: vi.fn().mockReturnValue(of({ isOnboarded: true })),
      getSemaine: vi.fn().mockReturnValue(of(semaine())),
      getPropositions: vi.fn().mockReturnValue(of([proposition()])),
      getStatsNutrition: vi.fn().mockReturnValue(EMPTY),
      getSanteResume: vi.fn().mockReturnValue(EMPTY),
      getRecuperation: vi.fn().mockReturnValue(of([])),
      getNoctuaBriefings: vi.fn().mockReturnValue(of([])),
    };
    TestBed.configureTestingModule({
      imports: [Aujourdhui],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: chironApi },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        { provide: LancementSeanceService, useValue: lancement },
        { provide: DialogueService, useValue: dialogue },
      ],
    });
  });

  function ouvrir(): HTMLElement {
    fixture = TestBed.createComponent(Aujourdhui);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function titre(element: HTMLElement): string {
    return element.querySelector('h1')?.textContent?.trim() ?? '';
  }

  function bouton(element: HTMLElement, libelle: string): HTMLButtonElement | undefined {
    return Array.from(element.querySelectorAll('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
  }

  it('propose la séance qui vient, avec ses exercices et ses charges', () => {
    const element = ouvrir();

    expect(titre(element)).toBe('Push');
    expect(element.textContent).toContain('Développé couché');
    expect(element.textContent).toContain('4 × 6-8');
    expect(element.textContent).toContain('82,5 kg');

    bouton(element, 'Commencer')?.click();
    expect(lancement.commencer).toHaveBeenCalledWith('144');
  });

  it('montre où en est la semaine', () => {
    const texte = ouvrir().textContent?.replaceAll(/\s/g, ' ') ?? '';

    expect(texte).toMatch(/séances\s+2\s+\/4/);
    expect(texte).toMatch(/kilos soulevés\s+12 130/);
    expect(texte).toContain("8 semaines d'affilée");
  });

  it('mène au détail une fois la séance du jour faite', () => {
    const faite = { id: 91, titre: 'Push', tonnage: 6400, nbSeries: 18, dureeMin: 62, muscles: [] };
    chironApi['getSemaine'].mockReturnValue(
      of(semaine({ jours: [{ date: AUJOURD_HUI, tonnage: 6400, seances: [faite] }] })),
    );

    const element = ouvrir();

    expect(titre(element)).toBe('Push');
    expect(element.querySelector('a[href="/session/91?from=journal"]')).not.toBeNull();
  });

  it('fait passer la séance en cours avant tout le reste', () => {
    TestBed.inject(ActiveSessionService).start('144', 'Push', []);

    const element = ouvrir();

    expect(titre(element)).toBe('Push');
    bouton(element, 'Reprendre')?.click();
    expect(lancement.reprendre).toHaveBeenCalledOnce();
  });

  it('invite à créer un programme quand il n y en a pas', () => {
    chironApi['getPropositions'].mockReturnValue(of([]));

    const element = ouvrir();

    expect(titre(element)).toBe('Forge ton premier programme');
    expect(element.querySelector('a[href="/programme/new"]')).not.toBeNull();
  });

  it('ne propose qu un seul « Réessayer » quand le serveur ne répond pas', () => {
    const panne = throwError(() => new Error('503'));
    Object.keys(chironApi)
      .filter((methode) => methode !== 'getProfileSetup')
      .forEach((methode) => chironApi[methode].mockReturnValue(panne));

    const element = ouvrir();

    expect(titre(element)).toBe('Le serveur ne répond pas');
    const boutons = Array.from(element.querySelectorAll('button')).filter(
      (candidat) => candidat.textContent?.trim() === 'Réessayer',
    );
    expect(boutons).toHaveLength(1);

    chironApi['getSemaine'].mockReturnValue(of(semaine()));
    chironApi['getPropositions'].mockReturnValue(of([proposition()]));
    boutons[0].click();
    fixture.detectChanges();

    expect(titre(element)).toBe('Push');
  });

  it('attend la séance du jour avant d afficher le mot de Noctua', () => {
    const note = {
      id: 1,
      type: 'REVEIL',
      dateReference: AUJOURD_HUI,
      lu: false,
      createdAt: '2026-12-22T07:00:00',
      titre: 'Réveil',
      premierParagraphe: 'Nuit de 7 h 12.',
    };
    chironApi['getNoctuaBriefings'].mockReturnValue(of([note]));
    expect(ouvrir().textContent).toContain('Nuit de 7 h 12.');

    chironApi['getPropositions'].mockReturnValue(NEVER);
    expect(ouvrir().textContent).not.toContain('Nuit de 7 h 12.');
  });

  it('envoie un nouvel athlète remplir son profil', () => {
    chironApi['getProfileSetup'].mockReturnValue(of({ isOnboarded: false }));
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    ouvrir();

    expect(naviguer).toHaveBeenCalledWith(['/onboarding']);
  });

  it('lance ce que l athlète choisit dans la feuille', () => {
    dialogue.ouvrirFeuille.mockReturnValue({ closed: of({ type: 'programme', id: '146' }) });

    ouvrir().querySelector<HTMLButtonElement>('button[aria-label="Une autre séance"]')!.click();

    expect(lancement.commencer).toHaveBeenCalledWith('146');
  });
});
