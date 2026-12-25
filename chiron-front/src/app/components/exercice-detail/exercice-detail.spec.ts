import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, ExerciceDefinitionDto, PassagePrecedent } from '../../service/chiron-api';
import { ExamenService } from '../../service/examen.service';
import { PhotographeService } from '../../service/photographe.service';
import { ExerciceDetailComponent } from './exercice-detail';

const FICHE: ExerciceDefinitionDto = {
  id: 7,
  nomFr: 'Développé couché',
  nomEn: 'Bench press',
  musclePrincipal: 'PECTORAUX',
  musclesSecondaires: ['TRICEPS'],
  typeEquipement: 'BARRE',
  difficulte: 'DEBUTANT',
  imageUrl: '/a.jpg',
  imageUrl2: '/b.jpg',
  descriptionFr: 'Allonge-toi sur le banc. Descends la barre. Pousse.',
  descriptionEn: null,
  cardioType: null,
  wodType: null,
};

const PASSAGE = {
  quand: new Date().toISOString(),
  exercice: { series: [{ poids: 82.5, reps: 8 }] },
  chargeMax: 90,
  meilleur1Rm: 105,
} as PassagePrecedent;

describe('ExerciceDetailComponent', () => {
  let fixture: ComponentFixture<ExerciceDetailComponent>;
  const api = {
    getExerciceById: vi.fn(),
    getPassageAAfficher: vi.fn(),
    getCatalogue: vi.fn(),
    getExerciceImageUrl: () => '',
    getProfile: () => EMPTY,
  };

  beforeEach(async () => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getExerciceById.mockReset().mockReturnValue(of(FICHE));
    api.getPassageAAfficher.mockReset().mockReturnValue(of(null));
    api.getCatalogue.mockReset().mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [ExerciceDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: PhotographeService, useValue: { photo: async () => null } },
      ],
    }).compileComponents();
  });

  function ouvrir(): HTMLElement {
    fixture = TestBed.createComponent(ExerciceDetailComponent);
    fixture.componentRef.setInput('id', '7');
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it("découpe l'exécution en étapes", () => {
    const etapes = ouvrir().querySelectorAll('ol li p');

    expect([...etapes].map((e) => e.textContent?.trim())).toEqual([
      'Allonge-toi sur le banc.',
      'Descends la barre.',
      'Pousse.',
    ]);
  });

  it('range les consignes en placement, exécution et erreurs', () => {
    api.getExerciceById.mockReturnValue(
      of({
        ...FICHE,
        miseEnPlaceFr: 'Fesses et omoplates sur le banc.\nPieds à plat.',
        erreursFr: 'Décoller les fesses.',
      }),
    );
    const lire = (titre: string) =>
      [...element.querySelectorAll(`[aria-labelledby="${titre}"] li p`)].map((p) =>
        p.textContent?.trim(),
      );
    const element = ouvrir();

    expect(lire('titre-placement')).toEqual(['Fesses et omoplates sur le banc.', 'Pieds à plat.']);
    expect(lire('titre-execution')).toHaveLength(3);
    expect(lire('titre-erreurs')).toEqual(['Décoller les fesses.']);
  });

  it('résume le mouvement dans la langue choisie', () => {
    localStorage.setItem('chiron_lang', 'en');
    api.getExerciceById.mockReturnValue(
      of({ ...FICHE, resumeFr: 'Le grand classique.', resumeEn: 'The classic.' }),
    );
    const element = ouvrir();

    expect(element.textContent).toContain('The classic.');
    expect(element.textContent).not.toContain('Le grand classique.');
  });

  it("n'affiche ni placement ni erreurs quand la fiche n'en a pas", () => {
    const element = ouvrir();

    expect(element.querySelector('#titre-placement')).toBeNull();
    expect(element.querySelector('#titre-erreurs')).toBeNull();
  });

  it("rappelle la dernière fois, et se tait quand l'exercice n'a jamais été fait", () => {
    expect(ouvrir().textContent).not.toContain('Dernière fois');

    api.getPassageAAfficher.mockReturnValue(of(PASSAGE));
    const texte = ouvrir().textContent;
    expect(texte).toContain('Dernière fois');
    expect(texte).toContain('82,5');
  });

  it('montre le mouvement en image, et ne lance la 3D qu’à la demande', () => {
    api.getExerciceById.mockReturnValue(
      of({ ...FICHE, nomEn: 'Barbell Bench Press - Medium Grip' }),
    );
    const examiner = vi.spyOn(TestBed.inject(ExamenService), 'ouvrir').mockResolvedValue();
    const element = ouvrir();
    expect(element.querySelector('app-scene-achille')).toBeNull();

    element.querySelector<HTMLElement>('app-estrade-achille button')!.click();

    expect(examiner).toHaveBeenCalledWith([expect.objectContaining({ id: 7 })], {
      depuisLaFiche: true,
    });
  });

  it("garde les photos quand aucun geste ne montre fidèlement l'exercice", () => {
    api.getExerciceById.mockReturnValue(of({ ...FICHE, nomEn: 'Unheard-of Lift' }));
    const element = ouvrir();

    expect(element.querySelector('img[src="/b.jpg"]')).not.toBeNull();
    expect(element.querySelector('app-estrade-achille')).toBeNull();
  });

  it("propose de réessayer quand la fiche n'arrive pas", () => {
    api.getExerciceById.mockReturnValueOnce(throwError(() => new Error('réseau')));
    const element = ouvrir();

    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Réessayer'))!
      .click();
    fixture.detectChanges();

    expect(element.querySelector('h2')?.textContent).toContain('Développé couché');
  });
});
