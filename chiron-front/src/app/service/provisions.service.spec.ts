import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { CatalogueService } from './catalogue.service';
import { ChironApi } from './chiron-api';
import { MemoireReponses, ReponseGardee } from './memoire-reponses';
import { NavigationService } from './navigation.service';
import { ProvisionsService } from './provisions.service';
import { ReseauService } from './reseau.service';
import { StatueAffichee } from './statue-affichee';

const HEURE_MS = 3_600_000;

describe('ProvisionsService', () => {
  const gardees = new Map<string, ReponseGardee>();
  const memoire = {
    seancesChangeesLe: signal(0),
    lire: vi.fn(async (cle: string) => gardees.get(cle) ?? null),
    garder: vi.fn(async (cle: string, corps: unknown, quand: number) => {
      gardees.set(cle, { corps, quand });
    }),
    garderTout: vi.fn(async (parCle: Map<string, unknown>, quand: number) => {
      parCle.forEach((corps, cle) => gardees.set(cle, { corps, quand }));
      return true;
    }),
  };
  const api = {
    getPropositions: vi.fn(),
    getSeancesPreparees: vi.fn(),
    getProgrammeById: vi.fn(),
    getPassagePrecedent: vi.fn(),
    getSalles: vi.fn(() => of({ salles: [], seancesSansSalle: 0 })),
    getFiches: vi.fn(),
    getCatalogue: vi.fn(),
    adresseDeLaFiche: (id: number) => `/exercices/${id}`,
  };
  const navigation = { url: () => '/' };
  const versions = { isEnabled: false };
  let provisions: ProvisionsService;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    gardees.clear();
    memoire.seancesChangeesLe.set(0);
    navigation.url = () => '/';
    versions.isEnabled = false;
    const exercices = [{ exerciceDefinitionId: 7 }, { exerciceDefinitionId: null }];
    api.getSeancesPreparees.mockReset().mockReturnValue(of([]));
    api.getPropositions.mockReset().mockReturnValue(
      of([
        { id: 1, exercices },
        { id: 2, exercices: [{ exerciceDefinitionId: 7 }, { exerciceDefinitionId: 9 }] },
      ]),
    );
    api.getProgrammeById.mockReset().mockReturnValue(of({}));
    api.getPassagePrecedent.mockReset().mockReturnValue(of(null));
    api.getFiches.mockReset().mockReturnValue(of([{ id: 7 }, { id: 9 }]));
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'alice', isLoggedIn: () => true } },
        { provide: CatalogueService, useValue: { charger: vi.fn() } },
        { provide: MemoireReponses, useValue: memoire },
        { provide: NavigationService, useValue: navigation },
        { provide: SwUpdate, useValue: versions },
      ],
    });
    provisions = TestBed.inject(ProvisionsService);
  });

  it('lit une fois chaque séance et chaque dernière performance', async () => {
    await provisions.completer();

    expect(api.getProgrammeById.mock.calls).toEqual([
      ['alice', '1'],
      ['alice', '2'],
    ]);
    expect(api.getPassagePrecedent.mock.calls).toEqual([[7], [9]]);
    expect(provisions.carnet().seances).toBe(2);
  });

  it('range chaque fiche là où sa page ira la lire', async () => {
    await provisions.completer();

    expect(gardees.get('alice /exercices/9')?.corps).toEqual({ id: 9 });
    expect(provisions.carnet().fiches).toBe(2);
  });

  it('ne redescend rien tant que la réserve est fraîche', async () => {
    await provisions.completer();
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 2 * HEURE_MS);
    await provisions.completer();

    expect(api.getProgrammeById).toHaveBeenCalledTimes(2);
    expect(api.getFiches).toHaveBeenCalledOnce();
  });

  it('relit les séances que le coach a changées entre-temps', async () => {
    await provisions.completer();
    api.getPropositions.mockReturnValue(of([{ id: 3, exercices: [] }]));
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 2 * HEURE_MS);
    await provisions.completer();

    expect(api.getProgrammeById).toHaveBeenLastCalledWith('alice', '3');
    expect(provisions.carnet().seances).toBe(1);
  });

  it('garde aussi la séance préparée, avec ses dernières charges', async () => {
    api.getSeancesPreparees.mockReturnValue(
      of([{ id: 30, exercices: [{ exerciceDefinitionId: 12 }] }]),
    );
    await provisions.completer();

    expect(api.getProgrammeById).toHaveBeenCalledWith('alice', '30');
    expect(api.getPassagePrecedent).toHaveBeenCalledWith(12);
    expect(provisions.carnet().seances).toBe(3);
  });

  it('relit les séances dès que l’une d’elles a changé, sans reprendre les fiches', async () => {
    await provisions.completer();
    memoire.seancesChangeesLe.set(Date.now() + 1);
    await provisions.completer();

    expect(api.getProgrammeById).toHaveBeenCalledTimes(4);
    expect(api.getFiches).toHaveBeenCalledOnce();
  });

  it('redescend tout quand l’athlète le demande', async () => {
    await provisions.completer();
    await provisions.completer({ toutDeSuite: true });

    expect(api.getFiches).toHaveBeenCalledTimes(2);
  });

  it('laisse le réseau à la séance en cours', async () => {
    navigation.url = () => '/session/144';

    expect(await provisions.completer()).toBe(false);
    expect(api.getPropositions).not.toHaveBeenCalled();
  });

  it('ne compte pas des séances que la panne a empêché de lire', async () => {
    api.getPassagePrecedent.mockImplementation(() => {
      TestBed.inject(ReseauService).perdu();
      return throwError(() => new Error('panne'));
    });

    expect(await provisions.completer()).toBe(false);
    expect(provisions.carnet().seances).toBe(0);
  });

  it('garde l’image des mouvements de ses séances pour la salle sans réseau', async () => {
    versions.isEnabled = true;
    vi.stubGlobal('navigator', { serviceWorker: { controller: {}, addEventListener: vi.fn() } });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const lire = vi.fn(async (_adresse: string) => new Response());
    vi.stubGlobal('fetch', lire);
    const squat = {
      typeEquipement: 'BARRE',
      mouvement: 'SQUAT',
      musclePrincipal: 'QUADRICEPS',
      musclesSecondaires: [],
    };
    api.getCatalogue.mockReturnValue(
      of([
        { ...squat, id: 7, nomEn: 'Barbell Squat' },
        { ...squat, id: 8, nomEn: 'Front Barbell Squat' },
      ]),
    );

    await provisions.completer();

    const images = lire.mock.calls.map(([adresse]) => adresse).filter((a) => a.includes('/poses/'));
    expect(images).toEqual(['/images/poses/squat-barre-quadriceps.webp']);
    vi.unstubAllGlobals();
  });

  it('redescend tout pour la statue que l’athlète vient de choisir', async () => {
    const match = vi.fn(async (fichier: string) =>
      fichier.includes('atalante') ? undefined : new Response(),
    );
    vi.stubGlobal('caches', { match });
    vi.stubGlobal('requestIdleCallback', (agir: () => void) => agir());
    await provisions.completer();
    expect(provisions.modele()).toBe(true);

    TestBed.inject(StatueAffichee).montrer('atalante');
    TestBed.tick();
    await vi.waitFor(() => expect(provisions.modele()).toBe(false));

    expect(match).toHaveBeenLastCalledWith('/images/achille/atalante-v1.bin');
    vi.unstubAllGlobals();
  });

  it('dit que le modèle manque tant que ses deux fichiers ne sont pas gardés', async () => {
    const match = vi.fn(async (fichier: string) =>
      fichier.endsWith('.bin') ? new Response() : undefined,
    );
    vi.stubGlobal('caches', { match });
    await provisions.inventorier();
    expect(provisions.modele()).toBe(false);

    match.mockResolvedValue(new Response());
    await provisions.inventorier();
    expect(provisions.modele()).toBe(true);
    vi.unstubAllGlobals();
  });
});
