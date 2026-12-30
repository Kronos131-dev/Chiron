import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { Carnet, ProvisionsService } from '../../../service/provisions.service';
import { HorsConnexion } from './hors-connexion';

describe('HorsConnexion', () => {
  const provisions = {
    carnet: signal<Carnet>({ seances: 0, seancesLe: 0, fiches: 0, fichesLe: 0, empreinte: '' }),
    modele: signal(false),
    enCours: signal(false),
    completes: signal(false),
    inventorier: vi.fn(),
    completer: vi.fn(),
  };
  const notifications = { succes: vi.fn(), erreur: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [HorsConnexion],
      providers: [
        { provide: ProvisionsService, useValue: provisions },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    TestBed.inject(I18nService).setLang('fr');
  });

  function ouvrir() {
    const fixture = TestBed.createComponent(HorsConnexion);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const lignes = () =>
      [...element.querySelectorAll('li')].map((ligne) =>
        [...ligne.querySelectorAll('span')].map((texte) => texte.textContent?.trim()).join(' : '),
      );
    return { fixture, element, lignes };
  }

  it('montre ce qui est gardé et ce qui manque', () => {
    provisions.carnet.set({ seances: 1, seancesLe: 1, fiches: 1179, fichesLe: 1, empreinte: '' });

    expect(
      ouvrir()
        .lignes()
        .map((ligne) => ligne.replaceAll(/\s/g, ' ')),
    ).toEqual([
      'La statue et ses mouvements : Pas encore',
      'Tes séances et tes dernières charges : 1 séance',
      "Les fiches d'exercices : 1 179 fiches",
    ]);
  });

  it('garde tout sur demande et le dit', async () => {
    provisions.completer.mockResolvedValue(true);
    const { element, fixture } = ouvrir();

    element.querySelector('button')!.click();
    await fixture.whenStable();

    expect(provisions.completer).toHaveBeenCalledWith({ toutDeSuite: true });
    expect(notifications.succes).toHaveBeenCalledOnce();
  });

  it('prévient quand le réseau lâche', async () => {
    provisions.completer.mockResolvedValue(false);
    const { element, fixture } = ouvrir();

    element.querySelector('button')!.click();
    await fixture.whenStable();

    expect(notifications.erreur).toHaveBeenCalledOnce();
  });
});
