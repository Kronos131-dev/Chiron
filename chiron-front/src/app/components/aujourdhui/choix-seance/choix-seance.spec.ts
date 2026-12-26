import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropositionSeance } from '../../../service/chiron-api';
import { ChoixSeance } from './choix-seance';

const seance = (id: number, titre: string): PropositionSeance => ({
  id,
  titre,
  nbSeries: 3,
  exercices: [],
  muscles: [],
  derniereFois: null,
  suggeree: false,
});
const PUSH = seance(1, 'Push');
const JAMBES = seance(30, 'Jambes du jour');

describe('ChoixSeance', () => {
  const reference = { close: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    reference.close.mockReset();
  });

  function ouvrir(preparees: PropositionSeance[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ChoixSeance],
      providers: [
        { provide: DIALOG_DATA, useValue: { preparees, programmes: [PUSH] } },
        { provide: DialogRef, useValue: reference },
      ],
    });
    const fixture = TestBed.createComponent(ChoixSeance);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('met les séances préparées en tête, et permet de les retirer', () => {
    const element = ouvrir([JAMBES]);
    const rangees = [...element.querySelectorAll('li')].map((li) => li.textContent);

    expect(rangees[0]).toContain('Préparée pour toi');
    expect(rangees[1]).toContain('Push');

    element.querySelector('li')!.querySelector('button')!.click();
    expect(reference.close).toHaveBeenLastCalledWith({ type: 'programme', id: '30' });
    element.querySelector<HTMLButtonElement>('[aria-label="Retirer Jambes du jour"]')!.click();
    expect(reference.close).toHaveBeenLastCalledWith({ type: 'retirer', seance: JAMBES });
  });

  it('ne montre que les programmes quand rien n’est préparé', () => {
    expect(ouvrir([]).textContent).not.toContain('Préparée pour toi');
  });
});
