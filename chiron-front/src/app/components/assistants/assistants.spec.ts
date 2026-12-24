import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AccesAssistant, ChironApi } from '../../service/chiron-api';
import { Assistants } from './assistants';

describe('Assistants', () => {
  function ouvrir(acces: AccesAssistant[]): string {
    localStorage.setItem('chiron_lang', 'fr');
    TestBed.configureTestingModule({
      imports: [Assistants],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: { getAssistantsConnectes: vi.fn(() => of(acces)) } },
      ],
    });
    const fixture = TestBed.createComponent(Assistants);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
  }

  const complet = {
    id: 1,
    nom: 'Gemini',
    creeLe: '2026-12-01T10:00:00',
    utiliseLe: null,
    lectureSeule: false,
  };

  it('distingue un accès en lecture seule', () => {
    const texte = ouvrir([complet, { ...complet, id: 2, nom: 'Autre', lectureSeule: true }]);

    expect(texte.match(/Lecture seule/g)).toHaveLength(1);
    expect(texte).toContain('Actualise le connecteur');
  });

  it('ne parle d’actualiser que si un assistant est relié', () => {
    expect(ouvrir([])).not.toContain('Actualise le connecteur');
  });
});
