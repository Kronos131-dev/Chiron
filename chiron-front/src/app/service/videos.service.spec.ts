import { HttpErrorResponse, HttpEventType, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Subject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ChironApi, EtatVideo, VideoDto } from './chiron-api';
import { NotificationService } from './notification.service';
import { ReseauService } from './reseau.service';
import { VideosService } from './videos.service';

const MO = 1024 * 1024;
const TAILLE = 12 * MO;
const panne = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('VideosService', () => {
  const api = {
    ouvrirVideo: vi.fn(),
    envoyerMorceauDeVideo: vi.fn(),
    getVideo: vi.fn(),
    signalerEchecDeVideo: vi.fn(() => of(undefined)),
  };
  const notifications = { succes: vi.fn(), erreur: vi.fn() };
  let athlete = 'alice';
  let recus = 0;

  const video = (etat: EtatVideo = 'RECEPTION') => ({ etat, recus, taille: TAILLE }) as VideoDto;
  const prendre = (_cle: string, debut: number, morceau: Blob) => {
    recus = debut + morceau.size;
    return of(new HttpResponse({ body: video() }));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.setItem('chiron_lang', 'fr');
    athlete = 'alice';
    recus = 0;
    api.ouvrirVideo.mockReset().mockImplementation(() => of(video()));
    api.envoyerMorceauDeVideo.mockReset().mockImplementation(prendre);
    api.getVideo.mockReset().mockImplementation(() => of(video('PRETE')));
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => athlete } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  function confier(cle = 'a'): VideosService {
    const videos = TestBed.inject(VideosService);
    const fichier = { size: TAILLE, slice: (de: number, a: number) => morceauDe(de, a) } as Blob;
    videos.confier({ cle, fichier, exercice: 'Squat', definitionId: 4, poids: 100, reps: 5 });
    return videos;
  }

  function morceauDe(de: number, a: number): Blob {
    return { size: Math.min(a, TAILLE) - de } as Blob;
  }

  const debuts = () => api.envoyerMorceauDeVideo.mock.calls.map(([, debut]) => debut / MO);

  it('envoie la vidéo par morceaux de 5 Mo puis annonce qu’elle est prête', async () => {
    const videos = confier();
    await vi.advanceTimersByTimeAsync(2500);

    expect(api.ouvrirVideo).toHaveBeenCalledWith({
      cle: 'a',
      taille: TAILLE,
      exercice: 'Squat',
      definitionId: 4,
      poids: 100,
      reps: 5,
    });
    expect(debuts()).toEqual([0, 5, 10]);
    expect(notifications.succes).toHaveBeenCalledOnce();
    expect(videos.avanceeDe('a')).toBeNull();
  });

  it('reprend là où le serveur s’est arrêté, sans renvoyer ce qu’il a déjà', async () => {
    api.envoyerMorceauDeVideo
      .mockImplementationOnce(prendre)
      .mockImplementationOnce(() => panne(0));
    const videos = confier();
    await vi.advanceTimersByTimeAsync(0);
    expect(videos.avanceeDe('a')).toEqual({ part: 41, enPause: true });

    await vi.advanceTimersByTimeAsync(7500);

    expect(debuts()).toEqual([0, 5, 5, 10]);
    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('ne se croit pas hors ligne et ne repart pas en boucle quand un morceau se perd', async () => {
    api.envoyerMorceauDeVideo.mockImplementation(() => panne(0));
    confier();
    await vi.advanceTimersByTimeAsync(0);
    const reseau = TestBed.inject(ReseauService);
    expect(reseau.horsLigne()).toBe(false);

    for (let i = 0; i < 20; i++) {
      reseau.perdu();
      reseau.retrouve();
    }
    await vi.advanceTimersByTimeAsync(4000);
    expect(api.ouvrirVideo).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(api.ouvrirVideo).toHaveBeenCalledTimes(4);
  });

  it('dit au serveur ce que le téléphone a vu échouer', async () => {
    api.envoyerMorceauDeVideo.mockImplementationOnce(() => panne(0));
    confier();
    await vi.advanceTimersByTimeAsync(0);

    expect(api.signalerEchecDeVideo).toHaveBeenCalledExactlyOnceWith('a', {
      debut: 0,
      statut: 0,
      erreur: 'HttpErrorResponse',
      lecture: 'TypeError',
      essai: 1,
    });
  });

  it('repart dès que le réseau revient quand le serveur était injoignable', async () => {
    api.ouvrirVideo.mockImplementationOnce(() => panne(0));
    confier();
    await vi.advanceTimersByTimeAsync(0);
    expect(TestBed.inject(ReseauService).horsLigne()).toBe(true);

    TestBed.inject(ReseauService).retrouve();
    await vi.advanceTimersByTimeAsync(2500);

    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('réessaie de lui-même quand le serveur est occupé', async () => {
    api.ouvrirVideo.mockImplementationOnce(() => panne(503));
    confier();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.envoyerMorceauDeVideo).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(33_000);

    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('se met en pause quand plus rien ne passe, pas quand le réseau est seulement lent', async () => {
    const lent = new Subject<unknown>();
    api.envoyerMorceauDeVideo.mockReturnValueOnce(lent);
    const videos = confier();
    await vi.advanceTimersByTimeAsync(25_000);
    lent.next({ type: HttpEventType.UploadProgress, loaded: 3 * MO });
    await vi.advanceTimersByTimeAsync(25_000);
    expect(videos.avanceeDe('a')).toEqual({ part: 25, enPause: false });

    await vi.advanceTimersByTimeAsync(6000);

    expect(videos.avanceeDe('a')?.enPause).toBe(true);
  });

  it('abandonne une vidéo refusée et passe à la suivante', async () => {
    api.envoyerMorceauDeVideo.mockImplementationOnce(() => panne(422));
    const videos = confier('a');
    confier('b');
    await vi.advanceTimersByTimeAsync(2500);

    expect(notifications.erreur).toHaveBeenCalledOnce();
    expect(api.ouvrirVideo.mock.calls.map(([{ cle }]) => cle)).toEqual(['a', 'b']);
    expect(videos.avanceeDe('a')).toBeNull();
    expect([videos.estRefusee('a'), videos.estRefusee('b')]).toEqual([true, false]);
    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('coupe l’envoi en cours d’une vidéo supprimée', async () => {
    api.envoyerMorceauDeVideo.mockReturnValueOnce(NEVER);
    const videos = confier('a');
    confier('b');
    await vi.advanceTimersByTimeAsync(0);

    videos.oublier('a');
    await vi.advanceTimersByTimeAsync(2500);

    expect(notifications.erreur).not.toHaveBeenCalled();
    expect(notifications.succes).toHaveBeenCalledOnce();
    expect(videos.avanceeDe('b')).toBeNull();
  });

  it("n'envoie jamais la vidéo d'un autre compte", async () => {
    api.ouvrirVideo.mockImplementationOnce(() => panne(0));
    confier();
    await vi.advanceTimersByTimeAsync(0);
    athlete = 'bob';

    await vi.advanceTimersByTimeAsync(35_000);

    expect(api.ouvrirVideo).toHaveBeenCalledOnce();
  });
});
