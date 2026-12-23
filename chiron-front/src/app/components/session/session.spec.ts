import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import { ChironApi, ExerciceDefinitionDto, PassagePrecedent } from '../../service/chiron-api';
import { ReposService } from '../../service/repos.service';
import { SeanceEnCours } from './seance-en-cours';
import { Session } from './session';

const serie = (poids: number, reps: number) => ({ poids, reps, degressifs: [] });
const MODELE = {
  id: 7,
  titre: 'Push',
  weekNumber: 0,
  note: null,
  exercices: [
    {
      id: 31,
      nom: 'Développé couché',
      exerciceDefinitionId: 1,
      series: [serie(100, 8), serie(100, 8)],
    },
    { id: 32, nom: 'Dips', exerciceDefinitionId: 2, series: [serie(10, 10)] },
  ],
};
const POMPES = { id: 50, nomFr: 'Pompes', nomEn: 'Push-up' } as ExerciceDefinitionDto;

describe('Session', () => {
  let fixture: ComponentFixture<Session>;
  let seance: SeanceEnCours;
  let element: HTMLElement;
  const api = {
    getProgrammeById: vi.fn(),
    sauvegarderProgramme: vi.fn(),
    getPassagePrecedent: vi.fn(),
    getCatalogue: vi.fn(),
    getProfile: () => EMPTY,
    getReposPrefs: () => EMPTY,
    getActivites: () => of([]),
    getExerciceImageUrl: () => '',
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    api.getProgrammeById.mockReset().mockReturnValue(of(structuredClone(MODELE)));
    api.sauvegarderProgramme.mockReset().mockReturnValue(of(''));
    api.getPassagePrecedent.mockReset().mockReturnValue(of(null));
    api.getCatalogue.mockReset().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [Session],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
  });

  afterEach(() => TestBed.inject(ReposService).arreter());

  function ouvrir(entrees: Record<string, string> = {}): void {
    fixture = TestBed.createComponent(Session);
    fixture.componentRef.setInput('id', '7');
    Object.entries(entrees).forEach(([nom, valeur]) => fixture.componentRef.setInput(nom, valeur));
    fixture.detectChanges();
    element = fixture.nativeElement;
    seance = fixture.debugElement.injector.get(SeanceEnCours);
  }

  function bouton(texte: string): HTMLButtonElement {
    return [...element.querySelectorAll('button')].find((b) => b.textContent?.includes(texte))!;
  }

  function toucher(texte: string): void {
    bouton(texte).click();
    fixture.detectChanges();
  }

  const envoi = (rang: number) => api.sauvegarderProgramme.mock.calls[rang][1];
  const noms = (dto: { exercices: { nom: string }[] }) => dto.exercices.map(({ nom }) => nom);

  it("valide série après série, lance le repos, puis mène à l'exercice suivant", () => {
    ouvrir();

    toucher('Valider la série 1');
    expect(TestBed.inject(ReposService).enCours()).toBe(true);
    toucher('Valider la série 2');
    toucher('Suivant : Dips');

    expect(element.querySelector('h2')?.textContent).toContain('Dips');
  });

  it('garde les séries validées quand on quitte puis revient', () => {
    ouvrir();
    toucher('Valider la série 1');
    fixture.destroy();

    ouvrir();

    expect(api.getProgrammeById).toHaveBeenCalledOnce();
    expect(seance.faites()).toBe(1);
    expect(bouton('Valider la série 2')).toBeDefined();
  });

  it('signale un record, mais pas une charge déjà soulevée', () => {
    api.getPassagePrecedent.mockReturnValue(
      of({
        quand: '2026-12-01T10:00:00',
        exercice: { series: [serie(100, 8)] },
        chargeMax: 100,
        meilleur1Rm: 126.67,
      } as unknown as PassagePrecedent),
    );
    ouvrir();
    toucher('Valider la série 1');
    expect(seance.courant()!.series[0].record).toBe(false);

    seance.regler(seance.serieActive()!, { poids: 105 });
    fixture.detectChanges();
    toucher('Valider la série 2');

    expect(seance.courant()!.series[1].record).toBe(true);
  });

  it('ne prend pas un changement de notation pour un record', () => {
    api.getPassagePrecedent.mockReturnValue(
      of({
        quand: '2026-12-01T10:00:00',
        exercice: { series: [serie(60, 8)], charges: 2, unilateral: false },
        chargeMax: 60,
        meilleur1Rm: 74.5,
      } as unknown as PassagePrecedent),
    );
    ouvrir();

    toucher('Valider la série 1');

    expect(seance.courant()!.series[0].record).toBe(false);
  });

  it('fête une répétition de plus au poids du corps', () => {
    api.getPassagePrecedent.mockReturnValue(
      of({
        quand: '2026-12-01T10:00:00',
        exercice: { series: [serie(0, 10)], charges: 1, unilateral: false },
        chargeMax: 0,
        meilleur1Rm: 0,
        repsSansCharge: 10,
      } as unknown as PassagePrecedent),
    );
    ouvrir();
    seance.regler(seance.serieActive()!, { poids: 0, reps: 11 });
    fixture.detectChanges();
    toucher('Valider la série 1');
    toucher('Valider la série 2');

    expect(seance.courant()!.series.map(({ record }) => record)).toEqual([true, false]);
  });

  it('reprend un exercice comme on l’a noté la dernière fois', () => {
    ouvrir();
    api.getPassagePrecedent.mockReturnValue(
      of({
        quand: '2026-12-01T10:00:00',
        exercice: { series: [serie(24, 12)], charges: 1, unilateral: true },
        chargeMax: 24,
        meilleur1Rm: 34.56,
      } as unknown as PassagePrecedent),
    );

    seance.ajouter({ ...POMPES, typeEquipement: 'HALTERES', charges: 2, unilateral: false });

    expect(seance.exercices().at(-1)).toMatchObject({ charges: 1, unilateral: true });
  });

  it("n'accepte pas une série sans répétitions", () => {
    ouvrir();
    seance.regler(seance.serieActive()!, { reps: null });
    fixture.detectChanges();

    expect(bouton('Valider la série 1').disabled).toBe(true);
  });

  describe('fin de séance', () => {
    function finir(): void {
      const fin = fixture.componentInstance as unknown as { terminer(): void };
      fin.terminer();
      fixture.detectChanges();
    }

    it('rattache la séance à son modèle et y reporte la progression sans changer ses exercices', () => {
      ouvrir();
      seance.regler(seance.serieActive()!, { poids: 105 });
      seance.ajouter(POMPES, 32);
      finir();
      toucher('Enregistrer la séance');

      expect(envoi(0)).toMatchObject({ id: null, modeleId: 7, historique: true });
      expect(noms(envoi(0))).toEqual(['Développé couché', 'Pompes']);
      expect(envoi(1)).toMatchObject({ id: 7, historique: false });
      expect(noms(envoi(1))).toEqual(['Développé couché', 'Dips']);
      expect(envoi(1).exercices[0].series[0].poids).toBe(105);
      expect(TestBed.inject(ActiveSessionService).hasActiveSession()).toBe(false);
    });

    it('change aussi les exercices du modèle quand on le demande', () => {
      ouvrir();
      seance.ajouter(POMPES, 32);
      finir();
      element.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
      toucher('Enregistrer la séance');

      expect(noms(envoi(1))).toEqual(['Développé couché', 'Pompes']);
    });

    it("n'enregistre que les séries validées, sauf si l'athlète dit avoir oublié", () => {
      ouvrir();
      toucher('Valider la série 1');
      finir();
      toucher('Enregistrer la séance');
      expect(envoi(0).exercices.map((e: { series: unknown[] }) => e.series.length)).toEqual([1]);
      expect(envoi(1).exercices[0].series).toHaveLength(2);
    });

    it("enregistre tout quand rien n'a été validé", () => {
      ouvrir();
      finir();
      toucher('Enregistrer la séance');

      expect(noms(envoi(0))).toEqual(['Développé couché', 'Dips']);
    });

    it('garde la séance en cours quand le serveur refuse', () => {
      api.sauvegarderProgramme.mockReturnValue(throwError(() => new Error('503')));
      ouvrir();
      finir();
      toucher('Enregistrer la séance');

      expect(TestBed.inject(ActiveSessionService).hasActiveSession()).toBe(true);
      expect(bouton('Enregistrer la séance')).toBeDefined();
    });

    it('ne rattache aucun modèle à une séance interactive', () => {
      ouvrir({ interactive: 'true' });
      finir();
      toucher('Enregistrer la séance');

      expect(envoi(0)).toMatchObject({ id: 7, modeleId: null });
      expect(api.sauvegarderProgramme).toHaveBeenCalledOnce();
    });
  });

  it("reste interactive quand on y revient sans le paramètre d'URL", () => {
    ouvrir({ interactive: 'true' });
    fixture.destroy();
    ouvrir();

    expect(seance.interactive()).toBe(true);
    expect(bouton('Appuyer pour parler')).toBeDefined();
  });

  it('remplit un exercice ajouté avec la dernière fois et le met à la fin', () => {
    api.getPassagePrecedent.mockReturnValue(
      of({ quand: '2026-12-01T10:00:00', exercice: { series: [serie(40, 12)] } }),
    );
    ouvrir();
    seance.ajouter(POMPES);

    const dernier = seance.exercices().at(-1)!;
    expect(dernier.nom).toBe('Pompes');
    expect(dernier.series[0]).toMatchObject({ poids: 40, reps: 12 });
    expect(dernier.series[0].faite).toBeUndefined();
  });

  it("part sur l'écran du WOD de l'exercice en cours", () => {
    ouvrir();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    (fixture.componentInstance as unknown as { lancer(mode: string): void }).lancer('wod');

    expect(naviguer).toHaveBeenCalledWith(['/session', '7', 'wod', 31]);
  });

  it('consulter une séance du journal ne démarre rien', () => {
    ouvrir({ from: 'journal' });

    expect(element.querySelector('h2')?.textContent).toContain('Push');
    expect(element.textContent).not.toContain('Valider la série');
    expect(TestBed.inject(ActiveSessionService).hasActiveSession()).toBe(false);
  });
});
