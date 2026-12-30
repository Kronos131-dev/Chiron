import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../service/i18n.service';
import { StatueAffichee } from '../../../service/statue-affichee';
import { StatueService } from '../../../service/statue.service';
import { ChoixStatue } from './choix-statue';

describe('ChoixStatue', () => {
  const choisir = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    choisir.mockReset();
    TestBed.configureTestingModule({
      imports: [ChoixStatue],
      providers: [{ provide: StatueService, useValue: { choisir } }],
    });
    TestBed.inject(I18nService).setLang('fr');
  });

  function boutons(): HTMLButtonElement[] {
    const carte = TestBed.createComponent(ChoixStatue);
    carte.detectChanges();
    return [...carte.nativeElement.querySelectorAll('button')];
  }

  it('propose les deux statues et marque celle qui est montrée', () => {
    TestBed.inject(StatueAffichee).montrer('atalante');

    const [achille, atalante] = boutons();

    expect(achille.textContent).toContain('Achille');
    expect(achille.getAttribute('aria-pressed')).toBe('false');
    expect(atalante.textContent).toContain('Atalante');
    expect(atalante.getAttribute('aria-pressed')).toBe('true');
  });

  it('change de statue au toucher', () => {
    boutons()[1].click();

    expect(choisir).toHaveBeenCalledWith('atalante');
  });
});
