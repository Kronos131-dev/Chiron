import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { MemoireReponses, ReponseGardee } from './memoire-reponses';
import { deMemoireDabord, memoireInterceptor } from './memoire.interceptor';
import { ReseauService } from './reseau.service';

const ADRESSE = `${environment.apiUrl}/stats/semaine`;

describe('memoireInterceptor', () => {
  const gardees = new Map<string, ReponseGardee>();
  const memoire = {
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

  it("ne sert jamais la réponse d'un autre compte", async () => {
    gardees.set(`bob ${ADRESSE}`, { corps: { n: 1 }, quand: Date.now() });
    const echec = vi.fn();
    http.get(ADRESSE).subscribe({ error: echec });
    await laisserPasser();

    serveur.expectOne(ADRESSE).error(new ProgressEvent('error'), { status: 0 });

    expect(echec).toHaveBeenCalledOnce();
  });
});
