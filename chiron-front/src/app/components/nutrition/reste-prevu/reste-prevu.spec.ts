import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../../service/chiron-api';
import { RepasPrevu } from '../../../shared/nutrition';
import { RestePrevu } from './reste-prevu';

const prevu = (id: number, nom: string, kcal: number) =>
  ({ id, nom, macros: { kcal, proteines: 0, glucides: 0, lipides: 0 } }) as RepasPrevu;
const AJOUTE = { journee: {}, ajoutees: [8, 9] };

describe('RestePrevu', () => {
  let fixture: ComponentFixture<RestePrevu>;
  const fermer = vi.fn();
  const api = { noterLesPrevus: vi.fn((..._: unknown[]) => of(AJOUTE)) };
  const page = () => fixture.nativeElement as HTMLElement;
  const cases = () => [...page().querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const ajouter = () =>
    [...page().querySelectorAll('button')].find((bouton) => /Ajouter/.test(bouton.textContent!))!;
  const decocher = (rang: number) => {
    cases()[rang].click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [RestePrevu],
      providers: [
        { provide: ChironApi, useValue: api },
        { provide: DialogRef, useValue: { close: fermer } },
        {
          provide: DIALOG_DATA,
          useValue: {
            jour: '2026-12-23',
            prevus: [prevu(3, 'Déjeuner', 800), prevu(7, 'Shaker', 250), prevu(9, 'Skyr', 330)],
          },
        },
      ],
    });
    fixture = TestBed.createComponent(RestePrevu);
    fixture.detectChanges();
  });

  it('ajoute tout sauf le repas remplacé', () => {
    expect(cases().every(({ checked }) => checked)).toBe(true);
    decocher(0);
    expect(ajouter().textContent).toMatch(/580\skcal/);
    ajouter().click();

    expect(api.noterLesPrevus).toHaveBeenCalledWith('2026-12-23', expect.any(String), [7, 9]);
    expect(fermer).toHaveBeenCalledWith(AJOUTE);
  });

  it('n ajoute rien quand tout est décoché', () => {
    [0, 1, 2].forEach(decocher);

    expect(ajouter().disabled).toBe(true);
  });

  it('garde la même clé pour un nouvel essai', () => {
    api.noterLesPrevus.mockReturnValueOnce(throwError(() => new Error('réseau')));
    ajouter().click();
    fixture.detectChanges();
    expect(page().textContent).toContain("L'enregistrement n'a pas abouti");
    ajouter().click();

    const [premier, second] = api.noterLesPrevus.mock.calls;
    expect(second[1]).toBe(premier[1]);
  });
});
