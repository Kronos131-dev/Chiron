import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../service/auth.service';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { SeanceConsultee } from './seance-consultee';

const SEANCE = {
  id: 7,
  titre: 'Push',
  note: 'Bonne forme',
  weekNumber: 45,
  startTime: '2026-11-03T18:00:00',
  endTime: '2026-11-03T19:10:00',
  exercices: [
    {
      id: 11,
      nom: 'Curl',
      commentaire: 'Coude sensible',
      unilateral: true,
      blockId: 5,
      blockType: 'SUPERSET',
      series: [
        {
          id: 501,
          poids: 12,
          reps: 10,
          commentaire: 'dernière difficile',
          degressifs: [{ poids: 8, reps: 6 }],
        },
      ],
    },
    {
      id: 12,
      nom: 'Sortie',
      exerciceDefinitionId: 90,
      cardioType: 'COURSE_EXTERIEUR',
      blockId: 5,
      blockType: 'SUPERSET',
      series: [
        {
          id: 502,
          poids: 0,
          reps: 0,
          dureeMin: 30,
          distanceM: 5000,
          allureKmh: 10,
          courseTraceId: 321,
        },
      ],
    },
  ],
};

const BASIC = { id: 1, nom: 'Basic-Fit', exercices: [], seances: 0, derniereFois: null };

describe('SeanceConsultee', () => {
  let fixture: ComponentFixture<SeanceConsultee>;
  let page: HTMLElement;
  const api = {
    getProfile: () => EMPTY,
    getCatalogue: () => of([]),
    getExerciceImageUrl: () => '',
    getTraceCourse: () => EMPTY,
    getActivites: vi.fn(),
    getProgrammeById: vi.fn(),
    sauvegarderProgramme: vi.fn(),
    deleteProgramme: vi.fn(),
    getSalles: vi.fn(),
    situerLaSeance: vi.fn(),
  };
  const dialogue = { confirmer: vi.fn(), ouvrirFeuille: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getActivites.mockReset().mockReturnValue(of([]));
    api.getProgrammeById.mockReset().mockReturnValue(of(structuredClone(SEANCE)));
    api.sauvegarderProgramme.mockReset().mockReturnValue(of(''));
    api.deleteProgramme.mockReset().mockReturnValue(of(null));
    api.getSalles.mockReset().mockReturnValue(of({ salles: [BASIC], seancesSansSalle: 1 }));
    api.situerLaSeance.mockReset().mockReturnValue(of(null));
    dialogue.confirmer.mockReset().mockResolvedValue(true);
    TestBed.configureTestingModule({
      imports: [SeanceConsultee],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: dialogue },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
  });

  function ouvrir(externe = false): void {
    fixture = TestBed.createComponent(SeanceConsultee);
    fixture.componentRef.setInput('id', '7');
    fixture.componentRef.setInput('externe', externe);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  function toucher(nom: string): void {
    [...page.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === nom || b.getAttribute('aria-label') === nom)!
      .click();
    fixture.detectChanges();
  }

  it('annonce comme estimée la durée d’une séance oubliée ouverte', () => {
    api.getProgrammeById.mockReturnValue(
      of({ ...structuredClone(SEANCE), duree: { minutes: 68, estimee: true } }),
    );
    ouvrir();

    expect(page.textContent).toContain('≈\u00a01\u00a0h\u00a008');
  });

  it("garde tout ce que l'écran de modification ne montre pas", () => {
    ouvrir();
    toucher('Modifier');
    toucher('Enregistrer');

    const [, envoye] = api.sauvegarderProgramme.mock.calls[0];
    expect(envoye).toMatchObject({
      id: 7,
      note: 'Bonne forme',
      weekNumber: 45,
      startTime: '2026-11-03T18:00:00',
      endTime: '2026-11-03T19:10:00',
      historique: true,
    });
    expect(envoye.exercices[0]).toMatchObject({
      commentaire: 'Coude sensible',
      unilateral: true,
      blockId: 5,
      blockType: 'SUPERSET',
    });
    expect(envoye.exercices[0].series[0]).toMatchObject({
      commentaire: 'dernière difficile',
      degressifs: [{ poids: 8, reps: 6 }],
    });
    expect(envoye.exercices[1].series[0]).toMatchObject({
      dureeMin: 30,
      distanceM: 5000,
      allureKmh: 10,
      courseTraceId: 321,
    });
  });

  it('enregistre un titre et une note réécrits', () => {
    ouvrir();
    toucher('Modifier');
    const titre = page.querySelector('input')!;
    titre.value = 'Push lourd';
    titre.dispatchEvent(new Event('input'));
    const note = page.querySelector('textarea')!;
    note.value = '';
    note.dispatchEvent(new Event('input'));
    toucher('Enregistrer');

    expect(api.sauvegarderProgramme.mock.calls[0][1]).toMatchObject({
      titre: 'Push lourd',
      note: null,
    });
  });

  it("n'écrit rien quand on annule, et demande avant de perdre une saisie", async () => {
    ouvrir();
    toucher('Modifier');
    const titre = page.querySelector('input')!;
    titre.value = 'Autre';
    titre.dispatchEvent(new Event('input'));

    dialogue.confirmer.mockResolvedValue(false);
    toucher('Annuler');
    await fixture.whenStable();
    expect(page.querySelector('app-editeur-exercices')).not.toBeNull();

    dialogue.confirmer.mockResolvedValue(true);
    toucher('Annuler');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('app-editeur-exercices')).toBeNull();
    expect(api.sauvegarderProgramme).not.toHaveBeenCalled();
  });

  it('montre les zones cardiaques de la bonne activité', () => {
    api.getActivites.mockReturnValue(
      of([
        { seanceId: 8, fcMoyenne: 99 },
        { seanceId: 7, fcMoyenne: 141, minutesZoneCardio: 12, minutesZonePic: 3 },
      ]),
    );
    ouvrir();

    const montre = page.querySelector('app-activite-montre')!;
    expect(montre.querySelector('dd')?.textContent).toContain('141');
    expect(montre.querySelectorAll('ul li')).toHaveLength(4);
  });

  it("ne propose ni de modifier ni de supprimer la séance d'un autre", () => {
    ouvrir(true);

    expect(page.querySelector('[aria-label="Modifier"]')).toBeNull();
    expect(page.querySelector('[aria-label="Supprimer"]')).toBeNull();
    expect(api.getActivites).not.toHaveBeenCalled();
  });

  it('supprime après accord et revient au journal', async () => {
    ouvrir();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    toucher('Supprimer');
    await fixture.whenStable();

    expect(api.deleteProgramme).toHaveBeenCalledWith(7, 'alice');
    expect(naviguer).toHaveBeenCalledWith(['/journal'], { replaceUrl: true });
  });

  it('ajoute une vidéo à une série passée et la garde quand on modifie la séance', () => {
    dialogue.ouvrirFeuille.mockReset();
    ouvrir();
    toucher('Filmer la série 1');
    const [, donnees] = dialogue.ouvrirFeuille.mock.calls[0];
    expect(donnees).toMatchObject({ exercice: 'Curl', rang: 1, serieDuJournal: 501 });

    donnees.noter('cle-1');
    fixture.detectChanges();
    expect(page.querySelector('[aria-label="Vidéo de la série 1"]')).not.toBeNull();
    toucher('Modifier');
    toucher('Enregistrer');

    const [, envoye] = api.sauvegarderProgramme.mock.calls[0];
    expect(envoye.exercices[0].series[0].videoCle).toBe('cle-1');
  });

  it("ne montre pas les vidéos de la séance d'un autre", () => {
    ouvrir(true);

    expect(page.querySelector('app-bouton-video')).toBeNull();
  });

  it('indique après coup la salle de la séance', () => {
    dialogue.ouvrirFeuille.mockReturnValue({ closed: of({ id: 1 }) });
    ouvrir();

    const lieu = [...page.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Choisir une salle'),
    )!;
    lieu.click();
    fixture.detectChanges();

    expect(api.situerLaSeance).toHaveBeenCalledWith(7, 1);
    expect(lieu.textContent).toContain('Basic-Fit');
  });
});
