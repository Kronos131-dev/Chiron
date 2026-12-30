import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, VideoDto } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { Avancee, VideosService } from '../../../service/videos.service';
import { DonneesVideoSerie, VideoSerie } from './video-serie';

const PRETE: VideoDto = {
  id: 12,
  cle: 'cle-1',
  etat: 'PRETE',
  taille: 1000,
  recus: 1000,
  dureeMs: 30_000,
  creeLe: '2026-12-27T10:00:00',
  lien: '/api/videos/fichier/12?expire=1&signature=ab',
};
const echec = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('VideoSerie', () => {
  let fixture: ComponentFixture<VideoSerie>;
  let page: HTMLElement;
  const avancee = signal<Avancee | null>(null);
  const videos = {
    avanceeDe: vi.fn((cle: string | null) => (cle ? avancee() : null)),
    estRefusee: vi.fn(),
    confier: vi.fn(),
    oublier: vi.fn(),
    reprendre: vi.fn(),
  };
  const api = {
    getVideo: vi.fn(),
    supprimerVideo: vi.fn(),
    rattacherVideo: vi.fn(),
    adresseDeLaVideo: (lien: string) => `https://chiron.test${lien}`,
  };
  const noter = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('chiron_lang', 'fr');
    avancee.set(null);
    api.getVideo.mockReturnValue(of(PRETE));
    api.supprimerVideo.mockReturnValue(of(undefined));
    api.rattacherVideo.mockReturnValue(of(undefined));
  });

  function ouvrir(donnees: Partial<DonneesVideoSerie> = {}): void {
    TestBed.configureTestingModule({
      imports: [VideoSerie],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: VideosService, useValue: videos },
        { provide: DialogueService, useValue: { confirmer: () => Promise.resolve(true) } },
        { provide: DialogRef, useValue: { close: vi.fn() } },
        {
          provide: DIALOG_DATA,
          useValue: {
            rang: 2,
            exercice: 'Squat',
            definitionId: 4,
            serie: { poids: 100, reps: 5, videoCle: null },
            serieDuJournal: null,
            noter,
            ...donnees,
          } satisfies DonneesVideoSerie,
        },
      ],
    });
    fixture = TestBed.createComponent(VideoSerie);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  const filmee = { serie: { poids: 100, reps: 5, videoCle: 'cle-1' } };

  function choisir(taille: number): void {
    const champ = page.querySelector('input')!;
    const fichier = new File(['x'], 'serie.mp4', { type: 'video/mp4' });
    Object.defineProperty(fichier, 'size', { value: taille });
    Object.defineProperty(champ, 'files', { value: [fichier] });
    champ.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function toucher(texte: string): void {
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes(texte))!.click();
    fixture.detectChanges();
  }

  it('confie la vidéo à l’envoi et note sa clé sur la série en cours', () => {
    ouvrir();
    choisir(5000);

    const [envoyee] = videos.confier.mock.calls[0];
    expect(envoyee).toMatchObject({ exercice: 'Squat', definitionId: 4, poids: 100, reps: 5 });
    expect(noter).toHaveBeenCalledWith(envoyee.cle);
    expect(api.rattacherVideo).not.toHaveBeenCalled();
  });

  it.each([
    ['un téléphone', true, ['Filmer', 'Choisir dans la galerie'], 'environment'],
    ['un ordinateur', false, ['Ajouter une vidéo'], null],
  ])('propose ce que sait faire %s', (_, tactile, boutons, capture) => {
    vi.stubGlobal('matchMedia', (requete: string) => ({
      matches: requete === '(pointer: coarse)' && tactile,
    }));
    ouvrir();

    const proposes = [...page.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(boutons.every((bouton) => proposes.includes(bouton))).toBe(true);
    expect(proposes.includes('Choisir dans la galerie')).toBe(tactile);
    expect(page.querySelector('input')!.getAttribute('capture')).toBe(capture);
    vi.unstubAllGlobals();
  });

  it('refuse une vidéo trop lourde avant de l’envoyer', () => {
    ouvrir();
    choisir(240 * 1024 * 1024);

    expect(page.querySelector('[role="alert"]')?.textContent).toMatch(/240\sMo/);
    expect(videos.confier).not.toHaveBeenCalled();
    expect(noter).not.toHaveBeenCalled();
  });

  it('rattache d’abord la vidéo à la série du journal', () => {
    ouvrir({ serieDuJournal: 88 });
    choisir(5000);

    const [envoyee] = videos.confier.mock.calls[0];
    expect(api.rattacherVideo).toHaveBeenCalledWith(88, envoyee.cle);
  });

  it('n’envoie rien quand la série du journal ne peut pas être rattachée', () => {
    api.rattacherVideo.mockReturnValue(echec(0));
    ouvrir({ serieDuJournal: 88 });
    choisir(5000);

    expect(videos.confier).not.toHaveBeenCalled();
    expect(noter).not.toHaveBeenCalled();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('montre l’avancée de l’envoi, puis lit la vidéo une fois prête', () => {
    avancee.set({ part: 40, enPause: false });
    ouvrir(filmee);
    expect(page.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
    expect(api.getVideo).not.toHaveBeenCalled();

    avancee.set(null);
    fixture.detectChanges();

    expect(page.querySelector('video')?.getAttribute('src')).toBe(
      'https://chiron.test/api/videos/fichier/12?expire=1&signature=ab',
    );
  });

  it('laisse relancer un envoi en pause', () => {
    avancee.set({ part: 40, enPause: true });
    ouvrir(filmee);
    toucher('Envoyer maintenant');

    expect(videos.reprendre).toHaveBeenCalledOnce();
  });

  it.each([
    ['ILLISIBLE', 'n’arrive pas à lire', true],
    ['EFFACEE', 'au bout de 90 jours', false],
  ] as const)('explique une vidéo %s', (etat, texte, remplacable) => {
    api.getVideo.mockReturnValue(of({ ...PRETE, etat, lien: null }));
    ouvrir(filmee);

    expect(page.textContent).toContain(texte);
    expect(page.querySelector('input') !== null).toBe(remplacable);
    expect(page.querySelector('video')).toBeNull();
  });

  it('propose d’en ajouter une autre quand le serveur ne la connaît plus', () => {
    api.getVideo.mockReturnValue(echec(404));
    ouvrir(filmee);

    expect(page.textContent).toContain('n’existe plus');
    expect(page.querySelector('input')).not.toBeNull();
  });

  it('dit pourquoi une vidéo refusée n’est pas arrivée', () => {
    api.getVideo.mockReturnValue(echec(404));
    videos.estRefusee.mockReturnValueOnce(true);
    ouvrir(filmee);

    expect(page.textContent).toContain('n’arrive pas à lire');
    expect(page.querySelector('input')).not.toBeNull();
  });

  it('supprime la vidéo et la détache de la série', async () => {
    ouvrir(filmee);
    toucher('Supprimer la vidéo');
    await fixture.whenStable();

    expect(api.supprimerVideo).toHaveBeenCalledWith('cle-1');
    expect(videos.oublier).toHaveBeenCalledWith('cle-1');
    expect(noter).toHaveBeenCalledWith(null);
  });

  it.each([
    [null, true],
    [88, false],
  ])('sans réseau, série du journal %s : détachée %s', async (serieDuJournal, detachee) => {
    api.supprimerVideo.mockReturnValue(echec(0));
    ouvrir({ ...filmee, serieDuJournal });
    toucher('Supprimer la vidéo');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(noter.mock.calls).toEqual(detachee ? [[null]] : []);
    expect(page.querySelector('[role="alert"]') === null).toBe(detachee);
  });
});
