import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { MemoireReponses, ReponseGardee } from './memoire-reponses';
import {
  deMemoireDabord,
  memoireInterceptor,
  memoireSiCaTraine,
  sansMemoire,
} from './memoire.interceptor';
import { ReseauService } from './reseau.service';

const ADRESSE = `${environment.apiUrl}/stats/semaine`;

describe('memoireInterceptor', () => {
  const gardees = new Map<string, ReponseGardee>();
  const memoire = {
    lesSeancesOntChange: vi.fn(),
    lire: (cle: string) => Promise.resolve(gardees.get(cle) ?? null),
    garder: vi.fn((cle: string, corps: unknown, quand: number) => {
      gardees.set(cle, { corps, quand });
      return Promise.resolve();
    }),
  };
  let http: HttpClient;
  let serveur: HttpTestingController;
  let recues: unknown[];

  beforeEach(() => {
    gardees.clear();
    recues = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([memoireInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
        { provide: MemoireReponses, useValue: memoire },
      ],
    });
    http = TestBed.inject(HttpClient);
    serveur = TestBed.inject(HttpTestingController);
  });

  const lire = (options = {}) =>
    http.get(ADRESSE, options).subscribe((corps) => recues.push(corps));
  const lancerEnFauxTemps = () => {
    const attente: unknown[] = [];
    http.get(ADRESSE, memoireSiCaTraine()).subscribe((corps) => attente.push(corps));
    return attente;
  };
  const laisserPasser = () => new Promise((suite) => setTimeout(suite));

  it('montre la réponse gardée, puis la fraîche si elle a changé', async () => {
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    lire(deMemoireDabord());
    await laisserPasser();
    expect(recues).toEqual([{ n: 1 }]);

    serveur.expectOne(ADRESSE).flush({ n: 2 });

    expect(recues).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('attend le serveur quand l’écran ne demande pas la mémoire', async () => {
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    lire();
    await laisserPasser();
    expect(recues).toEqual([]);

    serveur.expectOne(ADRESSE).flush({ n: 2 });
    expect(recues).toEqual([{ n: 2 }]);
  });

  it('sert la réponse gardée et signale la panne quand le réseau manque', async () => {
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    lire();
    await laisserPasser();

    serveur.expectOne(ADRESSE).error(new ProgressEvent('error'), { status: 0 });

    expect(recues).toEqual([{ n: 1 }]);
    expect(TestBed.inject(ReseauService).horsLigne()).toBe(true);
  });

  it('sert la réponse gardée quand le réseau traîne', async () => {
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    vi.useFakeTimers();
    const attente = lancerEnFauxTemps();
    await vi.advanceTimersByTimeAsync(4100);
    vi.useRealTimers();

    expect(attente).toEqual([{ n: 1 }]);
  });

  it('attend le serveur aussi longtemps qu’il faut quand rien n’est gardé', async () => {
    vi.useFakeTimers();
    const attente = lancerEnFauxTemps();
    await vi.advanceTimersByTimeAsync(20_000);
    vi.useRealTimers();
    serveur.expectOne(ADRESSE).flush({ n: 2 });

    expect(attente).toEqual([{ n: 2 }]);
  });

  it('montre la réponse gardée tout de suite et se termine même si le réseau traîne', async () => {
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    const fin = vi.fn();
    vi.useFakeTimers();
    http.get(ADRESSE, deMemoireDabord({ sansTrainer: true })).subscribe({
      next: (corps) => recues.push(corps),
      complete: fin,
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(recues).toEqual([{ n: 1 }]);
    await vi.advanceTimersByTimeAsync(4100);
    vi.useRealTimers();

    expect(fin).toHaveBeenCalledOnce();
    expect(recues).toEqual([{ n: 1 }]);
  });

  it('retient qu’une séance a changé, pas qu’un réglage a changé', () => {
    http.post(`${environment.apiUrl}/settings/repos`, {}).subscribe();
    serveur.expectOne(`${environment.apiUrl}/settings/repos`).flush({});
    expect(memoire.lesSeancesOntChange).not.toHaveBeenCalled();

    http.post(`${environment.apiUrl}/programmes?username=alice`, {}).subscribe();
    serveur.expectOne(`${environment.apiUrl}/programmes?username=alice`).flush({});
    expect(memoire.lesSeancesOntChange).toHaveBeenCalledOnce();

    const salles = `${environment.apiUrl}/salles`;
    http.put(`${salles}/3/exercices/7`, {}).subscribe();
    serveur.expectOne(`${salles}/3/exercices/7`).flush({});
    expect(memoire.lesSeancesOntChange).toHaveBeenCalledOnce();

    http.put(`${salles}/seances/12`, {}).subscribe();
    serveur.expectOne(`${salles}/seances/12`).flush({});
    http.post(`${salles}/3/anciennes-seances`, {}).subscribe();
    serveur.expectOne(`${salles}/3/anciennes-seances`).flush({});
    expect(memoire.lesSeancesOntChange).toHaveBeenCalledTimes(3);

    http.put(`${environment.apiUrl}/journal/series/9/video`, {}).subscribe();
    serveur.expectOne(`${environment.apiUrl}/journal/series/9/video`).flush({});
    http.delete(`${environment.apiUrl}/videos/cle-1`).subscribe();
    serveur.expectOne(`${environment.apiUrl}/videos/cle-1`).flush({});
    expect(memoire.lesSeancesOntChange).toHaveBeenCalledTimes(5);
  });

  it('laisse la copie des écrans valable pendant qu’une vidéo part', async () => {
    const morceau = `${environment.apiUrl}/videos/cle-1/morceaux`;
    await new Promise((suite) => setTimeout(suite, 5));
    gardees.set(`alice ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    await new Promise((suite) => setTimeout(suite, 5));
    http.put(morceau, {}, sansMemoire()).subscribe();
    serveur.expectOne(morceau).flush({});

    lire(deMemoireDabord());
    await laisserPasser();

    expect(recues).toEqual([{ n: 1 }]);
    serveur.expectOne(ADRESSE).flush({ n: 1 });
  });

  it('ne garde pas une réponse déjà rangée ailleurs', async () => {
    memoire.garder.mockClear();
    lire(sansMemoire());
    await laisserPasser();
    serveur.expectOne(ADRESSE).flush({ n: 2 });

    expect(recues).toEqual([{ n: 2 }]);
    expect(memoire.garder).not.toHaveBeenCalled();
  });

  it("ne sert jamais la réponse d'un autre compte", async () => {
    gardees.set(`bob ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    const echec = vi.fn();
    http.get(ADRESSE).subscribe({ error: echec });
    await laisserPasser();

    serveur.expectOne(ADRESSE).error(new ProgressEvent('error'), { status: 0 });

    expect(echec).toHaveBeenCalledOnce();
  });
});
