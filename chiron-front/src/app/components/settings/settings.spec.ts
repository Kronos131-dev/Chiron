import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { ProvisionsService } from '../../service/provisions.service';
import { StatueService } from '../../service/statue.service';
import { AccordSante } from '../shared/accord-sante/accord-sante';
import { DeconnexionSante } from '../shared/deconnexion-sante/deconnexion-sante';
import { Settings } from './settings';

describe('Settings, données de santé', () => {
  const api = {
    getSettingsInfo: vi.fn(() => of({ email: null })),
    getProfile: vi.fn(() => of({})),
    getFitbitStatus: vi.fn(() => of({ linked: false })),
    getFitbitAuthorizeUrl: vi.fn(() => of({ authorizeUrl: 'https://google.test/accord' })),
    unlinkFitbit: vi.fn(() => of(undefined)),
  };
  const provisions = {
    carnet: signal({ seances: 0, seancesLe: 0, fiches: 0, fichesLe: 0, empreinte: '' }),
    modele: signal(false),
    enCours: signal(false),
    completes: signal(false),
    inventorier: vi.fn(),
  };
  const ouvrirFeuille = vi.fn();

  function reglages(): Settings {
    TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'danae' } },
        { provide: DialogueService, useValue: { ouvrirFeuille } },
        { provide: ProvisionsService, useValue: provisions },
        { provide: StatueService, useValue: { choisir: vi.fn() } },
      ],
    });
    TestBed.inject(I18nService).setLang('fr');
    const ecran = TestBed.createComponent(Settings);
    ecran.detectChanges();
    return ecran.componentInstance;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'open').mockReturnValue(null);
  });

  it('ne demande rien à Google sans accord explicite', async () => {
    ouvrirFeuille.mockReturnValue({ closed: of(undefined) });

    await reglages().connectFitbit();

    expect(ouvrirFeuille).toHaveBeenCalledWith(AccordSante);
    expect(api.getFitbitAuthorizeUrl).not.toHaveBeenCalled();
  });

  it("ouvre l'écran de Google une fois l'accord donné", async () => {
    ouvrirFeuille.mockReturnValue({ closed: of(true) });
    const ecran = reglages();

    await ecran.connectFitbit();
    ecran.ngOnDestroy();

    expect(window.open).toHaveBeenCalledWith('https://google.test/accord', '_blank');
  });

  it("transmet le choix d'effacer les données à la déconnexion", async () => {
    ouvrirFeuille.mockReturnValue({ closed: of({ effacer: true }) });

    await reglages().disconnectFitbit();

    expect(ouvrirFeuille).toHaveBeenCalledWith(DeconnexionSante);
    expect(api.unlinkFitbit).toHaveBeenCalledWith(true);
  });

  it('ne déconnecte rien si la feuille est refermée', async () => {
    ouvrirFeuille.mockReturnValue({ closed: of(undefined) });

    await reglages().disconnectFitbit();

    expect(api.unlinkFitbit).not.toHaveBeenCalled();
  });
});
