import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { Catalogue } from './catalogue';

function exercice(id: number, nomFr: string, musclePrincipal: string): ExerciceCatalogue {
  return {
    id,
    nomFr,
    nomEn: nomFr,
    alias: [],
    musclePrincipal,
    musclesSecondaires: [],
    typeEquipement: 'BARRE',
    mouvement: 'POUSSEE',
    difficulte: null,
    unilateral: false,
    photo: false,
    cardioType: null,
    wodType: null,
  };
}

const EXERCICES = [
  exercice(1, 'Squat à la barre', 'QUADRICEPS'),
  exercice(2, 'Développé couché', 'PECTORAUX'),
];

describe('Catalogue', () => {
  let fixture: ComponentFixture<Catalogue>;
  let element: HTMLElement;
  const getCatalogue = vi.fn();
  const getSexe = vi.fn();

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    getCatalogue.mockReset().mockReturnValue(of(EXERCICES));
    getSexe.mockReset().mockReturnValue(of('HOMME'));
    TestBed.configureTestingModule({
      imports: [Catalogue],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: { getCatalogue, getSexe, getExerciceImageUrl: () => '' } },
      ],
    });
  });

  function ouvrir(selection = false): void {
    fixture = TestBed.createComponent(Catalogue);
    fixture.componentRef.setInput('selection', selection);
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  function bouton(texte: string): HTMLButtonElement {
    return [...element.querySelectorAll('button')].find((b) => b.textContent?.includes(texte))!;
  }

  it("montre des exercices dès l'ouverture, chacun mène à sa fiche", () => {
    ouvrir();

    const liens = [...element.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/exercice/1', '/exercice/2']);
  });

  it('range les tuiles selon le sexe du profil, pas les filtres', () => {
    const premiereTuile = () => element.querySelector('ul button')?.textContent?.trim();
    ouvrir();
    expect(premiereTuile()).toBe('Pectoraux');

    getSexe.mockReturnValue(of('FEMME'));
    ouvrir();
    expect(premiereTuile()).toBe('Quadriceps');

    element.querySelector<HTMLElement>('button[aria-label^="Filtrer les exercices"]')!.click();
    TestBed.tick();
    const muscle = document.querySelector<HTMLInputElement>('app-filtres-catalogue input');
    expect(muscle?.value).toBe('PECTORAUX');
  });

  it('se limite aux exercices de la salle, et revient à tous', () => {
    ouvrir(true);
    fixture.componentRef.setInput('salle', {
      id: 1,
      nom: 'Basic-Fit',
      exercices: [{ definitionId: 2, repere: null }],
    });
    fixture.detectChanges();
    expect(element.textContent).toContain('Squat à la barre');

    bouton('Basic-Fit').click();
    fixture.detectChanges();

    expect(element.textContent).toContain('Développé couché');
    expect(element.textContent).not.toContain('Squat à la barre');
    expect(bouton('Basic-Fit').getAttribute('aria-pressed')).toBe('true');

    bouton('Basic-Fit').click();
    fixture.detectChanges();
    expect(element.textContent).toContain('Squat à la barre');
  });

  it('filtre sur le muscle touché et revient à la liste complète', () => {
    ouvrir();

    bouton('Pectoraux').click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(1);
    expect(element.querySelector('h2')?.textContent).toMatch(/1\sexercice/);

    bouton('Pectoraux').click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(2);
  });

  it('ajoute un muscle depuis le panneau des filtres, puis retire le premier', () => {
    ouvrir();
    const retraits = () =>
      [...element.querySelectorAll('button[aria-label^="Ne plus filtrer"]')].map((b) =>
        b.textContent?.trim(),
      );
    bouton('Pectoraux').click();
    fixture.detectChanges();
    expect(retraits()).toEqual(['Pectoraux']);

    element.querySelector<HTMLElement>('button[aria-label^="Filtrer les exercices"]')!.click();
    TestBed.tick();
    const panneau = document.querySelector('app-filtres-catalogue')!;
    expect(panneau.querySelector('legend')?.textContent).toBe('Muscle');
    const muscles = panneau.querySelector('fieldset')!;
    expect(muscles.querySelector<HTMLInputElement>('[value=PECTORAUX]')!.checked).toBe(true);
    muscles.querySelector<HTMLInputElement>('[value=QUADRICEPS]')!.click();
    fixture.detectChanges();
    expect(retraits()).toEqual(['Pectoraux', 'Quadriceps']);
    expect(element.querySelectorAll('a')).toHaveLength(2);

    bouton('Pectoraux').click();
    fixture.detectChanges();
    expect(retraits()).toEqual(['Quadriceps']);
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/exercice/1');
  });

  it('efface aussi les muscles depuis le panneau, sans toucher à la recherche', () => {
    ouvrir();
    const saisie = element.querySelector('input')!;
    saisie.value = 'barre';
    saisie.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    element.querySelector<HTMLElement>('button[aria-label^="Filtrer les exercices"]')!.click();
    TestBed.tick();
    const panneau = document.querySelector('app-filtres-catalogue')!;
    panneau.querySelector<HTMLInputElement>('[value=PECTORAUX]')!.click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(0);

    [...panneau.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Effacer')!
      .click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(1);
    expect(saisie.value).toBe('barre');
  });

  it('cherche au fil de la frappe et propose de tout effacer quand rien ne correspond', () => {
    ouvrir();
    const saisie = element.querySelector('input')!;

    saisie.value = 'zzzz';
    saisie.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.textContent).toContain('Aucun exercice ne correspond');

    bouton('Tout effacer').click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(2);
  });

  it('en sélection, rend le choix au parent et signale ce qui est déjà pris', () => {
    ouvrir(true);
    fixture.componentRef.setInput('choisis', [2]);
    fixture.detectChanges();
    const choix = vi.fn();
    fixture.componentInstance.choisir.subscribe(choix);

    const lignes = element.querySelectorAll<HTMLButtonElement>('li button[aria-pressed]');
    expect([...lignes].map((l) => l.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    lignes[0].click();
    expect(choix).toHaveBeenCalledWith(EXERCICES[0]);
  });

  it('après un échec, réessayer recharge la bibliothèque', () => {
    getCatalogue.mockReturnValueOnce(throwError(() => new Error('réseau')));
    ouvrir();
    expect(element.textContent).toContain("n'a pas pu être chargée");

    bouton('Réessayer').click();
    fixture.detectChanges();
    expect(element.querySelectorAll('a')).toHaveLength(2);
  });
});
