import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, NEVER, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import { ChironApi, PropositionSeance, Semaine } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { LancementSeanceService } from '../../service/lancement-seance.service';
import { NouveautesService } from '../../service/nouveautes.service';
import { ProvisionsService } from '../../service/provisions.service';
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
        exerciceDefinitionId: 1,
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
  const nouveautes = { montrer: vi.fn() };
  const dialogue = { ouvrirFeuille: vi.fn(), confirmer: vi.fn() };
  const PREPAREE = proposition({ id: 30, titre: 'Jambes du jour', suggeree: false });
  let chironApi: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    [lancement.commencer, lancement.reprendre, dialogue.ouvrirFeuille].forEach((f) =>
      f.mockReset(),
    );
    chironApi = {
      getProfile: vi.fn().mockReturnValue(EMPTY),
      getCatalogue: vi.fn().mockReturnValue(EMPTY),
      getProfileSetup: vi.fn().mockReturnValue(of({ isOnboarded: true })),
      getSemaine: vi.fn().mockReturnValue(of(semaine())),
      getPropositions: vi.fn().mockReturnValue(of([proposition()])),
      getSeancesPreparees: vi.fn().mockReturnValue(of([])),
      deleteProgramme: vi.fn().mockReturnValue(of(null)),
      getStatsNutrition: vi.fn().mockReturnValue(EMPTY),
      getSanteResume: vi.fn().mockReturnValue(EMPTY),
      getRecuperation: vi.fn().mockReturnValue(of([])),
    };
    TestBed.configureTestingModule({
      imports: [Aujourdhui],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: chironApi },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        { provide: LancementSeanceService, useValue: lancement },
        { provide: DialogueService, useValue: dialogue },
        { provide: NouveautesService, useValue: nouveautes },
        { provide: ProvisionsService, useValue: { completer: vi.fn() } },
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

  describe('avec une séance préparée', () => {
    beforeEach(() => chironApi['getSeancesPreparees'].mockReturnValue(of([PREPAREE])));

    it('la propose avant le programme du jour', () => {
      const element = ouvrir();

      expect(titre(element)).toBe('Jambes du jour');
      expect(element.textContent).toContain('Préparée pour toi, à faire une seule fois.');
      bouton(element, 'Commencer')?.click();
      expect(lancement.commencer).toHaveBeenCalledWith('30');
    });

    it('la propose aussi sans programme, ou quand les programmes ne répondent pas', () => {
      chironApi['getPropositions'].mockReturnValue(of([]));
      expect(titre(ouvrir())).toBe('Jambes du jour');

      chironApi['getPropositions'].mockReturnValue(throwError(() => new Error('503')));
      expect(titre(ouvrir())).toBe('Jambes du jour');
    });

    it('la rappelle sous la séance déjà faite aujourd’hui', () => {
      const faite = { id: 91, titre: 'Push', tonnage: 640, nbSeries: 9, dureeMin: 40, muscles: [] };
      chironApi['getSemaine'].mockReturnValue(
        of(semaine({ jours: [{ date: AUJOURD_HUI, tonnage: 640, seances: [faite] }] })),
      );

      const element = ouvrir();

      expect(titre(element)).toBe('Push');
      expect(element.textContent).toContain('« Jambes du jour » est prête.');
    });

    it('la fait apparaître dès le retour de l’assistant', () => {
      chironApi['getSeancesPreparees'].mockReturnValue(of([]));
      const element = ouvrir();
      expect(titre(element)).toBe('Push');

      chironApi['getSeancesPreparees'].mockReturnValue(of([PREPAREE]));
      document.dispatchEvent(new Event('visibilitychange'));
      fixture.detectChanges();

      expect(titre(element)).toBe('Jambes du jour');
      expect(chironApi['getPropositions']).toHaveBeenCalledOnce();
    });

    it('ne la repropose pas quand elle est faite et attend le réseau', () => {
      const envoi = { athlete: 'alice', seance: { modeleId: 30 }, modele: null };
      localStorage.setItem('chiron.envois', JSON.stringify([envoi]));

      expect(titre(ouvrir())).toBe('Push');
    });

    it('la retire quand l’athlète le confirme', async () => {
      dialogue.ouvrirFeuille.mockReturnValue({
        closed: of({ type: 'retirer', seance: PREPAREE }),
      });
      dialogue.confirmer.mockResolvedValue(true);
      const element = ouvrir();
      chironApi['getSeancesPreparees'].mockReturnValue(of([]));

      element.querySelector<HTMLButtonElement>('button[aria-label="Une autre séance"]')!.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(chironApi['deleteProgramme']).toHaveBeenCalledWith(30, 'alice');
      expect(titre(element)).toBe('Push');
    });
  });

  it('envoie un nouvel athlète remplir son profil', () => {
    nouveautes.montrer.mockClear();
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
