import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, Subject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSessionService } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import {
  ChironApi,
  ExerciceDefinitionDto,
  PassagePrecedent,
  Salle,
} from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { NotificationService } from '../../service/notification.service';
import { ReposService } from '../../service/repos.service';
import { SuiviSeanceService } from '../../service/suivi-seance.service';
import { EvenementCoach } from '../../shared/discussion';
import { SeanceEnCours } from './seance-en-cours';
import { Session } from './session';
import { DonneesVideoSerie } from './video-serie/video-serie';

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
const ilYa = (jours: number) => new Date(Date.now() - jours * 86_400_000).toISOString();
const TIRAGE = {
  id: 60,
  nomFr: 'Tirage vertical',
  nomEn: 'Lat Pulldown',
  typeEquipement: 'POULIE',
} as ExerciceDefinitionDto;
const BASIC: Salle = {
  id: 1,
  nom: 'Basic-Fit',
  exercices: [{ definitionId: 60, repere: 'siège 4' }],
  seances: 12,
  derniereFois: '2026-12-20T18:00:00',
};
const BUREAU: Salle = { ...BASIC, id: 2, nom: 'Bureau', exercices: [], seances: 2 };
const POMPES = { id: 50, nomFr: 'Pompes', nomEn: 'Push-up' } as ExerciceDefinitionDto;

describe('Session', () => {
  let fixture: ComponentFixture<Session>;
  let seance: SeanceEnCours;
  let element: HTMLElement;
  const passagePrecedent = vi.fn();
  const api = {
    getProgrammeALancer: vi.fn(),
    getProgrammeById: vi.fn(),
    sauvegarderProgramme: vi.fn(),
    getPassagePrecedent: passagePrecedent,
    getPassageAAfficher: passagePrecedent,
    getSexe: () => of(null),
    getPratiques: () => of([]),
    getCatalogue: vi.fn(),
    getProfile: () => EMPTY,
    getReposPrefs: () => EMPTY,
    getActivites: () => of([]),
    getExerciceImageUrl: () => '',
    comprendreLaCommande: vi.fn(),
    parlerAuCoach: vi.fn(),
    getSalles: vi.fn(),
    reconnaitreLaMachine: vi.fn(),
    suivreLaSeance: vi.fn(() => of(undefined)),
    oublierLaSeance: vi.fn(() => of(undefined)),
    getOrdresDeSeance: vi.fn(),
    conclureLOrdre: vi.fn(() => of(undefined)),
    getAssistantsConnectes: vi.fn(() => of([])),
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    api.getProgrammeALancer.mockReset().mockReturnValue(of(structuredClone(MODELE)));
    api.getProgrammeById.mockReset().mockReturnValue(of(structuredClone(MODELE)));
    api.sauvegarderProgramme.mockReset().mockReturnValue(of(''));
    passagePrecedent.mockReset().mockReturnValue(of(null));
    api.comprendreLaCommande.mockReset();
    api.parlerAuCoach.mockReset();
    api.reconnaitreLaMachine.mockReset();
    api.conclureLOrdre.mockClear();
    api.getOrdresDeSeance.mockReset().mockReturnValue(of([]));
    api.getCatalogue.mockReset().mockReturnValue(of([]));
    api.getSalles.mockReset().mockReturnValue(of({ salles: [], seancesSansSalle: 0 }));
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

  it.each([
    [2, '10 + 1'],
    [1, '2 + 2'],
  ])("charge l'haltère quand la série se note avec %s charge(s)", (charges, attendu) => {
    const fiche = { ...POMPES, nomEn: 'Unheard-of Lift', typeEquipement: 'HALTERES', charges: 2 };
    api.getCatalogue.mockReturnValue(of([fiche]));
    const exercice = {
      id: 31,
      nom: 'Inconnu',
      exerciceDefinitionId: 50,
      charges,
      series: [serie(charges === 2 ? 24 : 20, 8)],
    };
    api.getProgrammeALancer.mockReturnValue(of({ ...MODELE, exercices: [exercice] }));
    ouvrir();

    expect(element.querySelector('app-haltere-charge')?.textContent).toContain(attendu);
    toucher('Manche de 2');
    expect(bouton('Manche de 2,5')).toBeDefined();
  });

  it('garde les séries validées quand on quitte puis revient', () => {
    ouvrir();
    toucher('Valider la série 1');
    fixture.destroy();

    ouvrir();

    expect(api.getProgrammeALancer).toHaveBeenCalledOnce();
    expect(seance.faites()).toBe(1);
    expect(bouton('Valider la série 2')).toBeDefined();
  });

  it('enregistre la vidéo avec sa série, sans reprendre celles de la séance ouverte', () => {
    const modele = structuredClone(MODELE);
    Object.assign(modele.exercices[0].series[1], { videoCle: 'ancienne' });
    api.getProgrammeALancer.mockReturnValue(of(modele));
    const feuille = vi.spyOn(TestBed.inject(DialogueService), 'ouvrirFeuille');
    feuille.mockReturnValue(null!);
    ouvrir();
    element.querySelector<HTMLElement>('[aria-label="Filmer la série 1"]')!.click();
    (feuille.mock.calls[0][1] as DonneesVideoSerie).noter('cle-1');
    fixture.detectChanges();
    toucher('Valider la série 1');
    expect(element.querySelector('[aria-label="Vidéo de la série 1"]')).not.toBeNull();

    seance.enregistrer({ toutesLesSeries: true, exercicesDuModele: false }).subscribe();

    const cles = (rang: number) =>
      envoi(rang).exercices[0].series.map((s: { videoCle: string | null }) => s.videoCle);
    expect(cles(0)).toEqual(['cle-1', null]);
    expect(cles(1)).toEqual([null, null]);
  });

  it('signale un record, mais pas une charge déjà soulevée', () => {
    passagePrecedent.mockReturnValue(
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
    passagePrecedent.mockReturnValue(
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
    passagePrecedent.mockReturnValue(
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
    passagePrecedent.mockReturnValue(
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

  describe('dans une salle', () => {
    const passage = (salleId: number | null, poids: number, quand: string) =>
      ({
        quand,
        salleId,
        exercice: { series: [serie(poids, 10)], charges: 1, unilateral: false },
        chargeMax: poids,
        meilleur1Rm: poids * 1.33,
      }) as unknown as PassagePrecedent;
    const chezBasic = passage(1, 70, ilYa(6));
    const auBureau = passage(2, 45, ilYa(97));
    const mieux = {
      poids: 80,
      reps: 8,
      charges: 1,
      unilateral: false,
      quand: ilYa(11),
      salleId: 1,
    };

    beforeEach(() => {
      api.getSalles.mockReturnValue(of({ salles: [BASIC, BUREAU], seancesSansSalle: 0 }));
      api.getCatalogue.mockReturnValue(of([TIRAGE]));
      api.getProgrammeALancer.mockReturnValue(
        of({
          ...structuredClone(MODELE),
          exercices: [
            { id: 33, nom: 'Tirage vertical', exerciceDefinitionId: 60, series: [serie(50, 10)] },
          ],
        }),
      );
      passagePrecedent.mockReturnValue(
        of({ ...chezBasic, parSalle: [chezBasic, auBureau], mieux }),
      );
    });

    const texte = () => element.textContent!.replace(/\s+/g, ' ');

    it('part de la salle habituelle et montre ses charges, son repère et le mieux', () => {
      ouvrir();

      expect(bouton('Basic-Fit').getAttribute('aria-label')).toBe('Salle : Basic-Fit. Changer');
      expect(texte()).toMatch(/Dernière fois ici, .* : 70 kg × 10/);
      expect(texte()).toContain('siège 4');
      expect(texte()).toMatch(/Ton mieux : 80 kg × 8, /);
    });

    it('change de charges avec la salle, sans réseau, et juge le record sur place', () => {
      ouvrir();
      seance.choisirLaSalle(2);
      fixture.detectChanges();

      expect(texte()).toMatch(/Dernière fois ici, .* : 45 kg × 10/);
      expect(texte()).toMatch(/Ton mieux : 80 kg × 8, .* \(Basic-Fit\)/);
      expect(texte()).not.toContain('siège 4');
      expect(passagePrecedent).toHaveBeenCalledOnce();

      seance.regler(seance.serieActive()!, { poids: 70 });
      fixture.detectChanges();
      expect(texte()).toContain('Passer à 45 kg');
      seance.suivreLeConseil();
      expect(seance.courant()!.series[0].poids).toBe(45);
      seance.regler(seance.serieActive()!, { poids: 50 });
      fixture.detectChanges();

      toucher('Valider la série 1');
      expect(seance.courant()!.series[0].record).toBe(true);
    });

    it('part de la charge d’ici quand le programme a gardé celle d’une autre salle', () => {
      const auBureauHier = passage(2, 45, ilYa(1));
      passagePrecedent.mockReturnValue(
        of({ ...auBureauHier, parSalle: [auBureauHier, chezBasic], mieux }),
      );
      api.getProgrammeALancer.mockReturnValue(
        of({
          ...structuredClone(MODELE),
          exercices: [
            { id: 33, nom: 'Tirage vertical', exerciceDefinitionId: 60, series: [serie(45, 10)] },
          ],
        }),
      );
      ouvrir();
      expect(seance.courant()!.series[0].poids).toBe(70);

      seance.choisirLaSalle(2);
      fixture.detectChanges();
      expect(seance.courant()!.series[0].poids).toBe(45);

      seance.regler(seance.serieActive()!, { poids: 70 });
      fixture.detectChanges();
      expect(seance.courant()!.series[0].poids).toBe(70);
    });

    it('garde la charge choisie pour une séance préparée, dans la salle prévue', () => {
      passagePrecedent.mockReturnValue(
        of({ ...chezBasic, parSalle: [chezBasic, passage(2, 45, ilYa(20))], mieux }),
      );
      const [exercice] = structuredClone(MODELE).exercices;
      const series = [{ ...exercice.series[0], poids: 70, reps: 10 }];
      api.getProgrammeALancer.mockReturnValue(
        of({
          ...structuredClone(MODELE),
          preparee: true,
          salleId: 2,
          exercices: [{ ...exercice, exerciceDefinitionId: TIRAGE.id, series }],
        }),
      );
      ouvrir();

      expect(seance.salleId()).toBe(2);
      expect(seance.exercices()[0].series[0].poids).toBe(70);
      expect(seance.conseil()).toMatchObject({ raison: 'salle', poids: 45 });
    });

    it('part de la dernière charge quand une séance préparée n’en donne pas', () => {
      const [exercice] = structuredClone(MODELE).exercices;
      const series = [{ ...exercice.series[0], poids: 0, reps: 10 }];
      const prevu = { ...exercice, exerciceDefinitionId: TIRAGE.id, series };
      api.getProgrammeALancer.mockReturnValue(
        of({ ...structuredClone(MODELE), preparee: true, exercices: [prevu] }),
      );
      ouvrir();

      expect(seance.salleId()).toBe(1);
      expect(seance.exercices()[0].series[0].poids).toBe(70);
    });

    it('garde le zéro écrit à la main avant que la dernière charge arrive', () => {
      const [exercice] = structuredClone(MODELE).exercices;
      const series = [{ ...exercice.series[0], poids: 0, reps: 10 }];
      const prevu = { ...exercice, exerciceDefinitionId: TIRAGE.id, series };
      const reponse = new Subject<PassagePrecedent>();
      passagePrecedent.mockReturnValue(reponse);
      api.getProgrammeALancer.mockReturnValue(
        of({ ...structuredClone(MODELE), preparee: true, exercices: [prevu] }),
      );
      ouvrir();

      seance.regler(seance.serieActive()!, { poids: 0 });
      reponse.next({ ...chezBasic, parSalle: [chezBasic], mieux });
      fixture.detectChanges();

      expect(seance.exercices()[0].series[0].poids).toBe(0);
    });

    it('ajoute un exercice avec la charge d’ici, sauf si elle date de trois mois', () => {
      ouvrir();
      seance.choisirLaSalle(2);
      seance.ajouter(TIRAGE);
      expect(seance.exercices().at(-1)!.series[0].poids).toBe(70);

      passagePrecedent.mockReturnValue(
        of({ ...chezBasic, parSalle: [chezBasic, passage(2, 50, ilYa(20))], mieux }),
      );
      seance.ajouter(TIRAGE);
      expect(seance.exercices().at(-1)!.series[0].poids).toBe(50);
    });

    it('ne parle ni de record ni de progression dans une salle nouvelle', () => {
      api.getSalles.mockReturnValue(
        of({ salles: [{ ...BUREAU, id: 3, nom: 'Neuve' }, BASIC], seancesSansSalle: 0 }),
      );
      ouvrir();

      expect(texte()).toMatch(/Jamais noté ici. Basic-Fit, .* : 70 kg × 10/);
      expect(seance.conseil()).toBeNull();
      seance.regler(seance.serieActive()!, { poids: 200 });
      fixture.detectChanges();
      toucher('Valider la série 1');
      expect(seance.courant()!.series[0].record).toBe(false);
    });

    it('enregistre la séance dans la salle choisie, retrouvée après un redémarrage', () => {
      ouvrir();
      seance.choisirLaSalle(2);
      expect(JSON.parse(localStorage.getItem('chiron.activeSession')!).salleId).toBe(2);

      seance.enregistrer({ toutesLesSeries: true, exercicesDuModele: false }).subscribe();

      expect(envoi(0).salleId).toBe(2);
      expect(TestBed.inject(ActiveSessionService).salleChoisie()).toBeUndefined();
    });

    it('respecte un « sans salle » et ne propose pas de salle pour une sortie dehors', () => {
      ouvrir();
      seance.choisirLaSalle(null);
      fixture.detectChanges();
      expect(bouton('Choisir une salle')).toBeDefined();
      expect(seance.salleId()).toBeNull();

      TestBed.inject(ActiveSessionService).salleChoisie.set(undefined);
      seance.changer(seance.courant()!.id, { cardioType: 'COURSE_EXTERIEUR' });
      fixture.detectChanges();
      expect(seance.salleId()).toBeNull();
      expect(bouton('Basic-Fit')).toBeUndefined();
    });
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

    it('envoie une séance préparée avec son origine, sans rien y reporter', () => {
      api.getProgrammeALancer.mockReturnValue(
        of({ ...structuredClone(MODELE), preparee: true, salleId: 2 }),
      );
      ouvrir();
      expect(seance.suitUnModele()).toBe(false);
      finir();
      toucher('Enregistrer la séance');

      expect(envoi(0)).toMatchObject({ id: null, modeleId: 7 });
      expect(api.sauvegarderProgramme).toHaveBeenCalledOnce();
    });
  });

  it("reste interactive quand on y revient sans le paramètre d'URL", () => {
    ouvrir({ interactive: 'true' });
    fixture.destroy();
    ouvrir();

    expect(seance.interactive()).toBe(true);
    expect(element.querySelector('[aria-label="Ajouter ou changer"]')).not.toBeNull();
  });

  it('enregistre une séance libre avec le coach comme une nouvelle séance', () => {
    ouvrir({ id: 'libre', interactive: 'true' });
    expect(api.getProgrammeALancer).not.toHaveBeenCalled();
    expect(seance.titre()).toBe('Séance libre');

    seance.ajouter(POMPES);
    seance.enregistrer({ toutesLesSeries: true, exercicesDuModele: false }).subscribe();

    expect(envoi(0)).toMatchObject({ id: null, modeleId: null });
  });

  describe('dictée', () => {
    let moteur: { onresult(evenement: unknown): void };
    const action = (type: string, reste = {}) => ({
      ...{ type, cible: null, avec: null, lien: null, definitionId: null, nom: '' },
      ...{ serie: null, nombre: null, poids: null, reps: null, faite: false, douteux: false },
      ...reste,
    });
    const comprise = (...actions: unknown[]) => of({ question: false, reponse: null, actions });
    const feuille = () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'app-commande-vocale, app-feuille-ajout, app-photo-machine',
        ),
      ].at(-1) ?? null;
    const dansLaFeuille = (texte: string) =>
      [...feuille()!.querySelectorAll('button')].find((b) => b.textContent?.includes(texte))!;

    beforeEach(() => {
      vi.stubGlobal(
        'webkitSpeechRecognition',
        class {
          onresult = () => undefined;
          constructor() {
            moteur = this;
          }
          start(): void {}
          stop(): void {}
        },
      );
    });

    afterEach(() => {
      document.querySelectorAll('.cdk-overlay-container').forEach((calque) => calque.remove());
      vi.unstubAllGlobals();
    });

    async function troisSeriesALaMain(): Promise<string> {
      ouvrir();
      toucher('Valider la série 1');
      seance.regler(seance.serieActive()!, { poids: 105, reps: 6 });
      fixture.detectChanges();
      toucher('Valider la série 2');
      seance.aller(32);
      fixture.detectChanges();
      toucher('Valider la série 1');
      return JSON.stringify(seance.exercices());
    }

    async function ouvrirLAjout(): Promise<void> {
      element.querySelector<HTMLButtonElement>('[aria-label="Ajouter ou changer"]')!.click();
      await fixture.whenStable();
    }

    async function dicter(phrase: string): Promise<void> {
      await ouvrirLAjout();
      dansLaFeuille('Parler').click();
      await fixture.whenStable();
      moteur.onresult({ results: [Object.assign([{ transcript: phrase }], { isFinal: true })] });
      await fixture.whenStable();
    }

    it.each([
      ['une phrase non comprise', () => comprise()],
      ['une question', () => of({ question: true, reponse: null, actions: [] })],
      ['une erreur du serveur', () => throwError(() => ({ status: 503 }))],
      ['une coupure du réseau', () => throwError(() => ({ status: 0 }))],
      [
        'une proposition pas encore validée',
        () => comprise(action('RETIRER_EXERCICE', { cible: 1 })),
      ],
    ])('ne touche à aucune série après %s', async (_, reponse) => {
      api.comprendreLaCommande.mockImplementation(reponse);
      api.parlerAuCoach.mockReturnValue(
        of({
          nature: 'fin',
          reponse: { conversationId: 1, reply: 'Tu as fait **8 à 100**.', actions: [] },
        }),
      );
      const avant = await troisSeriesALaMain();

      await dicter('ajoute un pushdown');

      expect(api.comprendreLaCommande).toHaveBeenCalledOnce();
      expect(JSON.stringify(seance.exercices())).toBe(avant);
      const stockees = JSON.parse(localStorage.getItem('chiron.activeSession')!).exercices;
      expect(JSON.stringify(stockees)).toBe(avant);
      expect(feuille()!.textContent).not.toContain('*');
    });

    it.each([0, 504])(
      'dit que le réseau manque quand la demande est coupée (%i)',
      async (status) => {
        api.comprendreLaCommande.mockReturnValue(throwError(() => ({ status })));
        await troisSeriesALaMain();

        await dicter('ajoute un pushdown');

        expect(feuille()!.textContent).toContain('Pas de réseau');
      },
    );

    it('montre, applique, puis annule sans rien perdre', async () => {
      api.comprendreLaCommande.mockImplementation(() =>
        comprise(
          action('AJOUTER_EXERCICE', { nom: 'Pushdown' }),
          action('AJOUTER_EXERCICE', { nom: 'Curl poulie', avec: 3, lien: 'SUPERSET' }),
        ),
      );
      const avant = await troisSeriesALaMain();
      await dicter('ajoute un pushdown en superset avec un curl poulie');
      expect(feuille()!.textContent).toContain('Superset avec Pushdown');

      dansLaFeuille('Appliquer').click();
      await fixture.whenStable();

      expect(JSON.stringify(seance.exercices().slice(0, 2))).toBe(avant);
      expect(seance.exercices().map(({ nom }) => nom)).toEqual([
        'Développé couché',
        'Dips',
        'Pushdown',
        'Curl poulie',
      ]);
      const [notification] = TestBed.inject(NotificationService).visibles();
      notification.action!.executer();
      expect(JSON.stringify(seance.exercices())).toBe(avant);
    });

    it("n'annule plus une fois la séance modifiée", async () => {
      api.comprendreLaCommande.mockImplementation(() =>
        comprise(action('AJOUTER_SERIES', { cible: 2, reps: 9, faite: true })),
      );
      await troisSeriesALaMain();
      await dicter('9 dips');
      expect(feuille()).toBeNull();
      seance.ajouter(POMPES);

      TestBed.inject(NotificationService).visibles()[0].action!.executer();

      expect(seance.exercices()).toHaveLength(3);
      expect(seance.exercices()[1].series).toHaveLength(2);
    });

    it('lance le repos et signale le record d’une série dictée', async () => {
      passagePrecedent.mockReturnValue(
        of({
          quand: '2026-12-01T10:00:00',
          exercice: { series: [serie(100, 8)] },
          chargeMax: 100,
          meilleur1Rm: 126.67,
        }),
      );
      ouvrir();
      await dicter('8 à 110');

      expect(api.comprendreLaCommande).not.toHaveBeenCalled();
      expect(feuille()).toBeNull();

      expect(seance.courant()!.series[0]).toMatchObject({ poids: 110, faite: true, record: true });
      expect(TestBed.inject(ReposService).enCours()).toBe(true);
    });

    it('revient en arrière à la voix, même sans réseau', async () => {
      await troisSeriesALaMain();
      await dicter('pareil');
      await dicter('pareil');
      expect(seance.faites()).toBe(5);
      const annulables = () =>
        TestBed.inject(NotificationService)
          .visibles()
          .filter(({ action }) => action);
      expect(annulables()).toHaveLength(1);

      await dicter('annule');
      expect(seance.faites()).toBe(4);
      expect(annulables()).toHaveLength(0);

      expect(api.comprendreLaCommande).not.toHaveBeenCalled();
    });

    it('ajoute à la voix avec la charge de la salle choisie', async () => {
      const passage = (salleId: number, poids: number) =>
        ({
          quand: ilYa(6),
          salleId,
          exercice: { series: [serie(poids, 10)] },
        }) as never;
      api.getSalles.mockReturnValue(of({ salles: [BUREAU], seancesSansSalle: 0, habituelle: 2 }));
      api.getCatalogue.mockReturnValue(of([TIRAGE]));
      passagePrecedent.mockReturnValue(
        of({ ...(passage(1, 70) as object), parSalle: [passage(1, 70), passage(2, 45)] }),
      );
      api.comprendreLaCommande.mockReturnValue(
        comprise(action('AJOUTER_EXERCICE', { nom: 'Tirage vertical', definitionId: TIRAGE.id })),
      );
      ouvrir();

      await dicter('ajoute du tirage vertical');

      expect(seance.exercices().at(-1)!.series[0].poids).toBe(45);
    });

    it('applique tout de suite un exercice reconnu, mais fait vérifier un exercice douteux', async () => {
      api.getCatalogue.mockReturnValue(of([POMPES]));
      const pompes = (douteux: boolean) => () =>
        comprise(action('AJOUTER_EXERCICE', { nom: 'Pompes', definitionId: POMPES.id, douteux }));
      ouvrir();
      api.comprendreLaCommande.mockImplementation(pompes(false));
      await dicter('ajoute des pompes');
      expect(seance.exercices()).toHaveLength(3);
      expect(feuille()).toBeNull();

      api.comprendreLaCommande.mockImplementation(pompes(true));
      await dicter('ajoute des trompes');

      expect(seance.exercices()).toHaveLength(3);
      expect(dansLaFeuille('Appliquer')).toBeDefined();
    });

    describe('photo de la machine', () => {
      beforeEach(() => {
        api.getCatalogue.mockReturnValue(of([POMPES, TIRAGE]));
        vi.stubGlobal(
          'createImageBitmap',
          vi.fn(async () => ({ width: 10, height: 10, close: () => undefined })),
        );
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
          drawImage: () => undefined,
        } as unknown as null);
        vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
          'data:image/jpeg;base64,AAAA',
        );
      });

      afterEach(() => vi.restoreAllMocks());

      async function photographier(): Promise<void> {
        await ouvrirLAjout();
        const champ = feuille()!.querySelector<HTMLInputElement>('input[type=file]')!;
        Object.defineProperty(champ, 'files', { value: [new File(['x'], 'machine.jpg')] });
        champ.dispatchEvent(new Event('change'));
        await fixture.whenStable();
        await fixture.whenStable();
      }

      it("ajoute l'exercice touché juste après celui en cours, et s'annule", async () => {
        api.reconnaitreLaMachine.mockReturnValue(
          of({ machine: 'Tirage vertical', exercices: [60, 50, 9999] }),
        );
        ouvrir();
        await photographier();
        expect(api.reconnaitreLaMachine).toHaveBeenCalledWith('data:image/jpeg;base64,AAAA', null);

        dansLaFeuille('Pompes').click();
        await fixture.whenStable();

        expect(seance.exercices().map(({ nom }) => nom)).toEqual([
          'Développé couché',
          'Pompes',
          'Dips',
        ]);
        expect(seance.courant()!.nom).toBe('Développé couché');
        TestBed.inject(NotificationService).visibles()[0].action!.executer();
        expect(seance.exercices()).toHaveLength(2);
      });

      it("passe tout de suite au nouvel exercice quand l'actuel est fini", async () => {
        api.reconnaitreLaMachine.mockReturnValue(of({ machine: 'Poulie', exercices: [60] }));
        ouvrir();
        toucher('Valider la série 1');
        toucher('Valider la série 2');
        await photographier();
        dansLaFeuille('Tirage vertical').click();
        await fixture.whenStable();

        expect(seance.courant()!.nom).toBe('Tirage vertical');
      });

      it.each([
        ['aucune machine', () => of({ machine: null, exercices: [] }), 'Cadre-la en entier'],
        ['une machine inconnue', () => of({ machine: 'Rameur', exercices: [] }), '« Rameur »'],
        ['une panne du réseau', () => throwError(() => ({ status: 0 })), 'Pas de réseau'],
      ])('dit quoi faire devant %s, sans toucher à la séance', async (_, reponse, message) => {
        api.reconnaitreLaMachine.mockImplementation(reponse);
        ouvrir();
        await photographier();

        expect(feuille()!.textContent).toContain(message);
        expect(dansLaFeuille('Autre photo')).toBeDefined();
        expect(seance.exercices()).toHaveLength(2);
      });
    });

    describe('changement venu du coach ou d’un assistant', () => {
      const ordre = (actions: unknown[]) => ({
        id: 9,
        actions,
        reperes: [
          { id: '31', series: ['a', 'b'] },
          { id: '32', series: ['c'] },
        ],
      });

      it('s’applique une seule fois, se montre et s’annule', async () => {
        api.getOrdresDeSeance.mockReturnValue(
          of([ordre([action('RETIRER_EXERCICE', { cible: 2 })])]),
        );
        ouvrir();
        await fixture.whenStable();

        expect(seance.exercices().map(({ nom }) => nom)).toEqual(['Développé couché']);
        expect(api.conclureLOrdre).toHaveBeenCalledWith(9, true);
        const [notification] = TestBed.inject(NotificationService).visibles();
        expect(notification.texte).toBe('Changement reçu. Dips : retiré de la séance');

        notification.action!.executer();
        TestBed.inject(SuiviSeanceService).relever();
        await fixture.whenStable();
        expect(seance.exercices()).toHaveLength(2);
      });

      it('attend la fin de la dictée, dont il décalerait les numéros', async () => {
        ouvrir();
        await ouvrirLAjout();
        dansLaFeuille('Parler').click();
        await fixture.whenStable();
        api.getOrdresDeSeance.mockReturnValue(
          of([ordre([action('RETIRER_EXERCICE', { cible: 1 })])]),
        );
        TestBed.inject(SuiviSeanceService).relever();
        await fixture.whenStable();
        expect(seance.exercices()).toHaveLength(2);

        feuille()!.querySelector<HTMLButtonElement>('[aria-label="Fermer"]')!.click();
        await vi.waitFor(() => expect(seance.exercices()).toHaveLength(1));
      });

      it("est refusé quand l'exercice visé n'est plus là", async () => {
        api.getOrdresDeSeance.mockReturnValue(
          of([
            {
              ...ordre([action('RETIRER_EXERCICE', { cible: 1 })]),
              reperes: [{ id: 'parti', series: [] }],
            },
          ]),
        );
        ouvrir();
        await fixture.whenStable();

        expect(api.conclureLOrdre).toHaveBeenCalledWith(9, false);
        expect(seance.exercices()).toHaveLength(2);
      });
    });

    it('répond en un seul appel quand la séance suffit', async () => {
      api.comprendreLaCommande.mockReturnValue(
        of({ question: true, reponse: '**Trois minutes**, la charge est lourde.', actions: [] }),
      );
      ouvrir();

      await dicter('je me repose combien ?');

      expect(feuille()!.textContent).toContain('Trois minutes, la charge est lourde.');
      expect(api.parlerAuCoach).not.toHaveBeenCalled();
    });

    it('lit la réponse du coach phrase par phrase, avant qu’elle soit finie', async () => {
      const dites: string[] = [];
      vi.stubGlobal(
        'SpeechSynthesisUtterance',
        class {
          constructor(readonly text: string) {}
        },
      );
      vi.stubGlobal('speechSynthesis', {
        getVoices: () => [],
        cancel: () => undefined,
        speak: ({ text }: { text: string }) => dites.push(text),
      });
      const flux = new Subject<EvenementCoach>();
      api.comprendreLaCommande.mockReturnValue(of({ question: true, reponse: null, actions: [] }));
      api.parlerAuCoach.mockReturnValue(flux);
      ouvrir();
      await dicter('où en est mon dos ?');

      flux.next({ nature: 'texte', morceau: 'Ton **dos** progresse. Conti' });
      await fixture.whenStable();
      expect(dites).toEqual(['Ton dos progresse.']);
      expect(feuille()!.textContent).toContain('Conti');

      flux.next({ nature: 'texte', morceau: 'nue.' });
      const reply = 'Ton **dos** progresse. Continue.';
      flux.next({ nature: 'fin', reponse: { conversationId: 1, reply, actions: [] } });
      expect(dites).toEqual(['Ton dos progresse.', 'Continue.']);
    });

    it('envoie avec la phrase le conseil affiché à l’écran', async () => {
      passagePrecedent.mockReturnValue(
        of({
          quand: '2026-12-01T10:00:00',
          exercice: { series: [serie(100, 8), serie(100, 8)], unilateral: false, charges: 1 },
          chargeMax: 100,
          meilleur1Rm: 126.67,
        }),
      );
      api.comprendreLaCommande.mockImplementation(() => comprise());
      ouvrir();
      expect(element.textContent).toMatch(/8\sreps partout la dernière fois/);

      await dicter('je mets combien ?');
      expect(api.comprendreLaCommande.mock.calls[0][0].conseil).toMatch(/102,5\skg/);

      toucher('Passer à');
      expect(seance.courant()!.series.map(({ poids }) => poids)).toEqual([102.5, 102.5]);
      expect(element.textContent).not.toContain('Passer à');
    });

    it("laisse choisir un autre exercice que celui qu'il a compris", async () => {
      api.comprendreLaCommande.mockImplementation(() =>
        comprise(action('AJOUTER_EXERCICE', { nom: 'Pompe' })),
      );
      ouvrir();
      await dicter('ajoute des pompes');
      feuille()!.querySelector<HTMLButtonElement>('[aria-label^="Choisir un autre"]')!.click();
      await fixture.whenStable();
      const ecran = fixture.componentInstance as unknown as {
        ajouter(definition: ExerciceDefinitionDto): void;
      };
      ecran.ajouter(POMPES);
      await fixture.whenStable();
      dansLaFeuille('Appliquer').click();

      expect(seance.exercices().map(({ nom }) => nom)).toEqual([
        'Développé couché',
        'Dips',
        'Pompes',
      ]);
    });
  });

  it('remplit un exercice ajouté avec la dernière fois et le met à la fin', () => {
    passagePrecedent.mockReturnValue(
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
