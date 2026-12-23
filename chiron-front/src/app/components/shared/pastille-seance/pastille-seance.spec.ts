import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import { ActiveSessionService } from '../../../service/active-session.service';
import { LancementSeanceService } from '../../../service/lancement-seance.service';
import { NavigationService } from '../../../service/navigation.service';
import { PastilleSeance } from './pastille-seance';

describe('PastilleSeance', () => {
  let fixture: ComponentFixture<PastilleSeance>;
  const url = signal('/journal');
  const lancement = { reprendre: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 22, 18, 0, 0));
    localStorage.clear();
    localStorage.setItem('chiron_lang', 'fr');
    url.set('/journal');
    TestBed.configureTestingModule({
      imports: [PastilleSeance],
      providers: [
        { provide: NavigationService, useValue: { url } },
        { provide: LancementSeanceService, useValue: lancement },
      ],
    });
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  function pastille(): HTMLButtonElement | null {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('button');
  }

  it('reste absente tant qu aucune séance n est en cours', () => {
    fixture = TestBed.createComponent(PastilleSeance);

    expect(pastille()).toBeNull();
  });

  it('garde le chrono sous les yeux hors de la séance', () => {
    TestBed.inject(ActiveSessionService).start('144', 'Push', []);
    fixture = TestBed.createComponent(PastilleSeance);

    vi.advanceTimersByTime(65_000);

    expect(pastille()?.textContent).toContain('Push');
    expect(pastille()?.textContent).toContain('01:05');

    pastille()?.click();
    expect(lancement.reprendre).toHaveBeenCalledOnce();
  });

  it('s efface là où la séance est déjà proposée', () => {
    TestBed.inject(ActiveSessionService).start('144', 'Push', []);
    fixture = TestBed.createComponent(PastilleSeance);

    url.set('/session/144');
    expect(pastille()).toBeNull();

    url.set('/');
    expect(pastille()).toBeNull();
  });
});
