import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi, ExerciceCatalogue } from '../../../service/chiron-api';
import { surveillerLeRetour } from '../../../util/retour-navigateur';
import { Catalogue } from './catalogue';

function exercice(
  id: number,
  nomFr: string,
  musclePrincipal: string,
  surcharge: Partial<ExerciceCatalogue> = {},
): ExerciceCatalogue {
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
    ...surcharge,
  };
}

const SQUAT = exercice(1, 'Squat à la barre', 'QUADRICEPS', { famille: 'SQUAT' });
const COUCHE = exercice(2, 'Développé couché', 'PECTORAUX', { famille: 'DEVELOPPE_COUCHE' });
const ROWING = exercice(3, 'Rowing à la machine', 'DOS', {
  famille: 'ROWING',
  typeEquipement: 'MACHINE',
  alias: ['Iso-Lateral Rowing', 'Tirage assis'],
});
const ROWING_UN_BRAS = exercice(4, 'Rowing à la machine à un bras', 'DOS', {
  famille: 'ROWING',
  typeEquipement: 'MACHINE',
  varianteDe: 3,
  optionFr: 'Un bras',
  optionEn: 'One arm',
});
const ROWING_BARRE = exercice(5, 'Rowing à la barre', 'DOS', { famille: 'ROWING' });
const DOS_ETIRE = exercice(6, 'Étirement du dos', 'DOS', {
  mouvement: 'ETIREMENT',
  typeEquipement: 'POIDS_DU_CORPS',
});
const EXERCICES = [SQUAT, COUCHE, ROWING, ROWING_UN_BRAS, ROWING_BARRE, DOS_ETIRE];

describe('Catalogue', () => {
  let fixture: ComponentFixture<Catalogue>;
  let element: HTMLElement;
  const getCatalogue = vi.fn();
  const getSexe = vi.fn();
  const getPratiques = vi.fn();

  beforeAll(() => surveillerLeRetour());

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    getCatalogue.mockReset().mockReturnValue(of(EXERCICES));
    getSexe.mockReset().mockReturnValue(of('HOMME'));
    getPratiques.mockReset().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [Catalogue],
      providers: [
        provideRouter([]),
        {
          provide: ChironApi,
          useValue: { getCatalogue, getSexe, getPratiques, getExerciceImageUrl: () => '' },
        },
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

  function toucher(texte: string): void {
    bouton(texte).click();
    fixture.detectChanges();
  }

  function ecrire(texte: string): HTMLInputElement {
    const saisie = element.querySelector('input')!;
    saisie.value = texte;
    saisie.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    return saisie;
  }

  function ouvrirLesFiltres(): HTMLElement {
    element.querySelector<HTMLElement>('button[aria-label^="Filtrer les exercices"]')!.click();
    TestBed.tick();
    return document.querySelector<HTMLElement>('app-filtres-catalogue')!;
  }

  function cocher(panneau: HTMLElement, valeur: string): void {
    panneau.querySelector<HTMLInputElement>(`[value=${valeur}]`)!.click();
    fixture.detectChanges();
  }

  const liens = () => [...element.querySelectorAll('a')].map((a) => a.getAttribute('href'));
  const titres = () =>
    [...element.querySelectorAll('h2, h3')].map((titre) => titre.textContent?.trim());

  it("ouvre sur les muscles, sans liste interminable, pour un athlète qui n'a rien noté", () => {
    ouvrir();

    expect(liens()).toEqual([]);
    expect(element.textContent).not.toContain('Tes exercices');
    expect(bouton('Dos')).toBeTruthy();
    expect(bouton('Étirements').textContent).toContain('1');
  });

  it('met en tête les exercices de l’athlète, du plus fait au moins fait', () => {
    getPratiques.mockReturnValue(
      of([
        { definitionId: 5, fois: 12 },
        { definitionId: 1, fois: 4 },
      ]),
    );
    ouvrir();

    expect(titres().slice(-3)).toEqual(['Tes exercices', 'Par muscle', 'À part']);
    expect(liens()).toEqual(['/exercice/5', '/exercice/1']);
    expect(element.textContent).toMatch(/12\sfois en 3\smois/);
  });

  it('descend du muscle au mouvement, puis remonte', () => {
    ouvrir();

    toucher('Dos');
    expect(titres()).toEqual(['Dos', 'Par mouvement', 'À part']);
    expect(bouton('Rowing').textContent).toMatch(/2\sexercices : barre, machine|machine, barre/);

    toucher('Rowing');
    expect(titres()).toEqual(['Rowing', 'Machine', 'Barre']);
    expect(liens()).toEqual(['/exercice/3', '/exercice/4', '/exercice/5']);
    expect(element.querySelector('a[href="/exercice/4"]')?.textContent?.trim()).toBe('Un bras');

    element.querySelector<HTMLElement>('button[aria-label="Retour"]')!.click();
    fixture.detectChanges();
    expect(titres()[0]).toBe('Dos');
  });

  it('ne garde qu’un matériel du mouvement, et revient à tous en changeant de mouvement', () => {
    ouvrir();
    toucher('Dos');
    toucher('Rowing');

    toucher('Barre');
    expect(liens()).toEqual(['/exercice/5']);
    expect(bouton('Barre').getAttribute('aria-pressed')).toBe('true');

    element.querySelector<HTMLElement>('button[aria-label="Retour"]')!.click();
    fixture.detectChanges();
    toucher('Rowing');
    expect(liens()).toHaveLength(3);
  });

  it('rappelle dans chaque muscle ce que l’athlète y fait déjà', () => {
    getPratiques.mockReturnValue(
      of([
        { definitionId: 1, fois: 12 },
        { definitionId: 5, fois: 4 },
      ]),
    );
    ouvrir();
    toucher('Dos');

    expect(titres().slice(0, 2)).toEqual(['Dos', 'Tu les fais déjà']);
    expect(liens()).toEqual(['/exercice/5']);
  });

  it('retrouve une machine par le nom écrit dessus, et le rappelle sous le sien', () => {
    ouvrir();

    ecrire('iso lateral');
    expect(liens()).toEqual(['/exercice/3']);
    expect(element.textContent).toContain('Aussi appelé « Iso-Lateral Rowing »');

    ecrire('rowing machine');
    expect(element.textContent).not.toContain('Aussi appelé');
  });

  it('reprend sa place une fois la recherche effacée', () => {
    ouvrir();
    toucher('Dos');
    ecrire('squat');
    expect(liens()).toEqual(['/exercice/1']);

    ecrire('');
    expect(titres()[0]).toBe('Dos');
  });

  it('range les tuiles selon le sexe du profil, pas les filtres', () => {
    const premiereTuile = () => element.querySelector('app-rayons ul button')?.textContent?.trim();
    ouvrir();
    expect(premiereTuile()).toBe('Pectoraux');

    getSexe.mockReturnValue(of('FEMME'));
    ouvrir();
    expect(premiereTuile()).toBe('Quadriceps');

    expect(ouvrirLesFiltres().querySelector('input')?.value).toBe('PECTORAUX');
  });

  it('se limite aux exercices de la salle, les plus faits en tête, et revient aux muscles', () => {
    getPratiques.mockReturnValue(of([{ definitionId: 2, fois: 3 }]));
    ouvrir(true);
    fixture.componentRef.setInput('salle', {
      id: 1,
      nom: 'Basic-Fit',
      exercices: [
        { definitionId: 5, repere: null },
        { definitionId: 2, repere: null },
      ],
    });
    fixture.detectChanges();

    toucher('Basic-Fit');
    expect(bouton('Basic-Fit').getAttribute('aria-pressed')).toBe('true');
    const lignes = [...element.querySelectorAll('app-lignes-exercices li')];
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      expect.stringContaining('Développé couché'),
      expect.stringContaining('Rowing à la barre'),
    ]);

    toucher('Basic-Fit');
    expect(titres()).toContain('Par muscle');
  });

  it('ajoute un muscle depuis le panneau des filtres, puis retire le premier', () => {
    ouvrir();
    const retraits = () =>
      [...element.querySelectorAll('button[aria-label^="Ne plus filtrer"]')].map((b) =>
        b.textContent?.trim(),
      );
    const panneau = ouvrirLesFiltres();
    cocher(panneau, 'PECTORAUX');
    cocher(panneau, 'QUADRICEPS');
    expect(retraits()).toEqual(['Pectoraux', 'Quadriceps']);
    expect(liens()).toEqual(['/exercice/1', '/exercice/2']);

    toucher('Pectoraux');
    expect(retraits()).toEqual(['Quadriceps']);
    expect(liens()).toEqual(['/exercice/1']);
  });

  it('efface aussi les muscles depuis le panneau, sans toucher à la recherche', () => {
    ouvrir();
    const saisie = ecrire('squat');
    const panneau = ouvrirLesFiltres();
    cocher(panneau, 'PECTORAUX');
    expect(liens()).toHaveLength(0);

    [...panneau.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Effacer')!
      .click();
    fixture.detectChanges();
    expect(liens()).toHaveLength(1);
    expect(saisie.value).toBe('squat');
  });

  it('propose de tout effacer quand rien ne correspond', () => {
    ouvrir();
    ecrire('zzzz');
    expect(element.textContent).toContain('Aucun exercice ne correspond');

    toucher('Tout effacer');
    expect(titres()).toContain('Par muscle');
  });

  it('en sélection, rend le choix au parent et signale ce qui est déjà pris, option comprise', () => {
    ouvrir(true);
    fixture.componentRef.setInput('choisis', [4]);
    toucher('Dos');
    toucher('Rowing');
    const choix = vi.fn();
    fixture.componentInstance.choisir.subscribe(choix);

    expect(bouton('Un bras').getAttribute('aria-pressed')).toBe('true');
    expect(bouton('Rowing à la barre').getAttribute('aria-pressed')).toBe('false');
    bouton('Un bras').click();
    bouton('Rowing à la barre').click();
    expect(choix.mock.calls).toEqual([[ROWING_UN_BRAS], [ROWING_BARRE]]);
  });

  it('en sélection, le retour du téléphone efface la recherche puis remonte d’un cran', async () => {
    history.pushState({ navigationId: 1 }, '', '/session');
    const reculer = async () => {
      history.back();
      await new Promise((suite) => setTimeout(suite, 60));
      fixture.detectChanges();
    };
    ouvrir(true);
    toucher('Dos');
    toucher('Rowing');
    ecrire('squat');

    await reculer();
    expect(titres()[0]).toBe('Rowing');
    await reculer();
    expect(titres()[0]).toBe('Dos');
    await reculer();
    expect(titres()).toContain('Par muscle');
    expect(location.pathname).toBe('/session');
  });

  it('après un échec, réessayer recharge la bibliothèque', () => {
    getCatalogue.mockReturnValueOnce(throwError(() => new Error('réseau')));
    ouvrir();
    expect(element.textContent).toContain("n'a pas pu être chargée");

    toucher('Réessayer');
    toucher('Dos');
    expect(bouton('Rowing')).toBeTruthy();
  });
});
