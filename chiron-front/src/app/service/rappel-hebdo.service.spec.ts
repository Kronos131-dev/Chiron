import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from './chiron-api';
import { RappelHebdoService } from './rappel-hebdo.service';

describe('RappelHebdoService', () => {
  const cles = { p256dh: 'p', auth: 'a' };
  const abonnement = {
    endpoint: 'https://fcm.googleapis.com/x',
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: cles }),
  };
  let courant: BehaviorSubject<unknown>;
  let push: Record<string, unknown>;
  let api: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    vi.stubGlobal('PushManager', class {});
    localStorage.setItem('chiron_lang', 'fr');
    courant = new BehaviorSubject<unknown>(null);
    push = {
      isEnabled: true,
      subscription: courant,
      requestSubscription: vi.fn(async () => {
        courant.next(abonnement);
        return abonnement;
      }),
      unsubscribe: vi.fn(async () => courant.next(null)),
    };
    api = {
      getClePush: vi.fn(() => of({ clePublique: 'cle' })),
      getAppareilsPrevenus: vi.fn(() => of([abonnement.endpoint])),
      prevenirCetAppareil: vi.fn(() => of(undefined)),
      nePlusPrevenirCetAppareil: vi.fn(() => of(undefined)),
    };
  });

  afterEach(() => vi.unstubAllGlobals());

  function creer(avecPush = true): RappelHebdoService {
    TestBed.configureTestingModule({
      providers: [
        { provide: ChironApi, useValue: api },
        ...(avecPush ? [{ provide: SwPush, useValue: push }] : []),
      ],
    });
    return TestBed.inject(RappelHebdoService);
  }

  it('abonne l’appareil et le dit au serveur, puis fait marche arrière', async () => {
    const rappel = creer();

    await rappel.activer();
    expect(api['prevenirCetAppareil']).toHaveBeenCalledWith({
      endpoint: abonnement.endpoint,
      keys: cles,
      langue: 'fr',
    });
    expect(rappel.actif()).toBe(true);

    await rappel.desactiver();
    expect(api['nePlusPrevenirCetAppareil']).toHaveBeenCalledWith(abonnement.endpoint);
    expect(push['unsubscribe']).toHaveBeenCalledOnce();
    expect(rappel.actif()).toBe(false);
  });

  it('abandonne un abonnement fait avec une autre clé avant d’en demander un', async () => {
    courant.next(abonnement);

    await creer().activer();

    expect(push['unsubscribe']).toHaveBeenCalledBefore(
      push['requestSubscription'] as ReturnType<typeof vi.fn>,
    );
  });

  it('reste éteint si le serveur ne connaît pas cet appareil sur ce compte', async () => {
    courant.next(abonnement);
    api['getAppareilsPrevenus'].mockReturnValue(of([]));
    const rappel = creer();

    await rappel.verifier();

    expect(rappel.actif()).toBe(false);
  });

  it('se rallume et laisse passer le refus de l’athlète', async () => {
    push['requestSubscription'] = vi.fn(() => Promise.reject(new Error('refus')));
    const rappel = creer();

    await expect(rappel.activer()).rejects.toThrow('refus');
    expect(rappel.actif()).toBe(false);
    expect(rappel.occupe()).toBe(false);
  });

  it('n’est pas proposé sans service worker', async () => {
    const rappel = creer(false);

    expect(rappel.possible).toBe(false);
    await expect(rappel.oublier()).resolves.toBeUndefined();
  });
});
