import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, PropositionSeance } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { Programme } from './programme';
import { ActionSurProgramme } from './fiche-programme/fiche-programme';

function proposition(id: number, titre: string, suggeree = false): PropositionSeance {
  return { id, titre, suggeree, nbSeries: 12, exercices: [], muscles: [], derniereFois: null };
}

describe('Programme', () => {
  let fixture: ComponentFixture<Programme>;
  let page: HTMLElement;
  let reponse: ActionSurProgramme;
  const api = {
    getProfile: () => EMPTY,
    getCatalogue: () => EMPTY,
    getPropositions: vi.fn(),
    updateProgrammesOrder: vi.fn(),
    deleteProgramme: vi.fn(),
  };
  const dialogue = {
    ouvrirFeuille: vi.fn(() => ({ closed: of(reponse) })),
    confirmer: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    api.getPropositions
      .mockReset()
      .mockReturnValue(
        of([proposition(1, 'Push'), proposition(2, 'Pull', true), proposition(3, 'Jambes')]),
      );
    api.updateProgrammesOrder.mockReset().mockReturnValue(of(null));
    api.deleteProgramme.mockReset().mockReturnValue(of(null));
    dialogue.confirmer.mockReset().mockResolvedValue(true);
    TestBed.configureTestingModule({
      imports: [Programme],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: dialogue },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
  });

  function ouvrir(): void {
    fixture = TestBed.createComponent(Programme);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  function agir(titre: string, action: ActionSurProgramme): void {
    reponse = action;
    page.querySelector<HTMLButtonElement>(`[aria-label^="${titre},"]`)!.click();
    fixture.detectChanges();
  }

  const titres = () => [...page.querySelectorAll('h2')].map((h) => h.textContent?.trim());

  it('met en avant la séance qui suit dans le cycle', () => {
    ouvrir();
    const carte = [...page.querySelectorAll('li')].find((li) => li.textContent?.includes('Pull'));

    expect(carte?.textContent).toContain('À faire ensuite');
  });

  it('démarre une séance en un geste depuis sa carte', async () => {
    ouvrir();
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.querySelector<HTMLButtonElement>('[aria-label="Commencer Push"]')!.click();
    await fixture.whenStable();

    expect(naviguer).toHaveBeenCalledWith(['/session', '1']);
  });

  it('enregistre le nouvel ordre sans exiger de glisser', () => {
    ouvrir();
    agir('Jambes', 'monter');

    expect(titres()).toEqual(['Push', 'Jambes', 'Pull']);
    expect(api.updateProgrammesOrder).toHaveBeenCalledWith('alice', [1, 3, 2]);
  });

  it("revient à l'ordre d'avant si l'enregistrement échoue", () => {
    api.updateProgrammesOrder.mockReturnValue(throwError(() => new Error('500')));
    ouvrir();
    agir('Push', 'descendre');

    expect(titres()).toEqual(['Push', 'Pull', 'Jambes']);
  });

  it('ne supprime rien sans confirmation', async () => {
    dialogue.confirmer.mockResolvedValue(false);
    ouvrir();
    agir('Push', 'supprimer');
    await fixture.whenStable();
    expect(api.deleteProgramme).not.toHaveBeenCalled();

    dialogue.confirmer.mockResolvedValue(true);
    agir('Push', 'supprimer');
    await fixture.whenStable();
    expect(api.deleteProgramme).toHaveBeenCalledWith(1, 'alice');
  });

  it('retrouve un programme sans se soucier des accents', () => {
    api.getPropositions.mockReturnValue(
      of(['Épaules', 'A', 'B', 'C', 'D', 'E', 'F'].map((titre, id) => proposition(id, titre))),
    );
    ouvrir();
    const champ = page.querySelector<HTMLInputElement>('input[type="search"]')!;
    champ.value = 'epau';
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(titres()).toEqual(['Épaules']);
  });
});
