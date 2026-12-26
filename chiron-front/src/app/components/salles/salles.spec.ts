import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, ExerciceCatalogue, Salle } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { Salles } from './salles';
import { UneSalle } from './une-salle/une-salle';

const BASIC: Salle = {
  id: 1,
  nom: 'Basic-Fit',
  exercices: [{ definitionId: 60, repere: 'siège 4' }],
  seances: 12,
  derniereFois: '2026-12-20T18:00:00',
};
const TIRAGE = {
  id: 60,
  nomFr: 'Tirage vertical',
  nomEn: 'Lat Pulldown',
  typeEquipement: 'POULIE',
  musclePrincipal: 'DOS',
} as ExerciceCatalogue;

describe('Mes salles', () => {
  const api = {
    getProfile: () => EMPTY,
    getSalles: vi.fn(),
    creerSalle: vi.fn(),
    getCatalogue: () => of([TIRAGE]),
    getExerciceImageUrl: () => '',
    rangerExercice: vi.fn(),
    rattacherLesAnciennesSeances: vi.fn(),
  };
  const dialogue = { confirmer: vi.fn(), ouvrirFeuille: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getSalles.mockReset().mockReturnValue(of({ salles: [BASIC], seancesSansSalle: 42 }));
    api.creerSalle.mockReset().mockReturnValue(of({ ...BASIC, id: 2, nom: 'Bureau' }));
    api.rangerExercice.mockReset().mockReturnValue(of(BASIC));
    api.rattacherLesAnciennesSeances.mockReset().mockReturnValue(of({ ...BASIC, seances: 54 }));
    dialogue.confirmer.mockReset().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: dialogue },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
  });

  function ouvrirLaListe() {
    const fixture = TestBed.createComponent(Salles);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  function ouvrirLaSalle() {
    const fixture = TestBed.createComponent(UneSalle);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  function bouton(page: HTMLElement, texte: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) => b.textContent?.includes(texte))!;
  }

  it('demande un nom à la première visite, puis ouvre la salle créée', () => {
    api.getSalles.mockReturnValue(of({ salles: [], seancesSansSalle: 0 }));
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { page } = ouvrirLaListe();

    page.querySelector('input')!.value = '  Bureau ';
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(api.creerSalle).toHaveBeenCalledWith('Bureau');
    expect(naviguer).toHaveBeenCalledWith(['/salles', 2]);
  });

  it('dit quand le nom est déjà pris', () => {
    api.creerSalle.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const { fixture, page } = ouvrirLaListe();
    bouton(page, 'Ajouter une salle').click();
    fixture.detectChanges();

    page.querySelector('input')!.value = 'Basic-Fit';
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(page.querySelector('[role=alert]')?.textContent).toContain('déjà une salle de ce nom');
  });

  it('range les exercices par muscle et note le réglage d’une machine', () => {
    dialogue.ouvrirFeuille.mockReturnValue({ closed: of({ type: 'noter', repere: 'siège 5' }) });
    const { fixture, page } = ouvrirLaSalle();
    expect(page.textContent).toContain('siège 4');

    bouton(page, 'Tirage vertical').click();
    fixture.detectChanges();

    expect(api.rangerExercice).toHaveBeenCalledWith(1, 60, 'siège 5');
    expect(page.textContent).toContain('siège 5');
  });

  it('rattache les anciennes séances après accord', async () => {
    const { fixture, page } = ouvrirLaSalle();
    expect(page.textContent).toMatch(/42\sséances passées n'ont pas de salle/);

    api.getSalles.mockReturnValue(of({ salles: [{ ...BASIC, seances: 54 }], seancesSansSalle: 0 }));
    bouton(page, 'Les rattacher').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.rattacherLesAnciennesSeances).toHaveBeenCalledWith(1);
    expect(page.textContent).toMatch(/54\sséances/);
    expect(bouton(page, 'Les rattacher')).toBeUndefined();
  });

  it('ne rattache rien sans accord', async () => {
    dialogue.confirmer.mockResolvedValue(false);
    const { fixture, page } = ouvrirLaSalle();

    bouton(page, 'Les rattacher').click();
    await fixture.whenStable();

    expect(api.rattacherLesAnciennesSeances).not.toHaveBeenCalled();
  });
});
