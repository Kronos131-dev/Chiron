import { Dialog } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NavigationService } from './navigation.service';
import { NotificationService } from './notification.service';
import { PwaUpdateService } from './pwa-update.service';

describe('PwaUpdateService', () => {
  const activateUpdate = vi.fn();
  const dialog = { openDialogs: [] as unknown[] };
  let url: string;
  let visibilite: DocumentVisibilityState;
  let versionUpdates: Subject<unknown>;
  let unrecoverable: Subject<unknown>;
  let champ: HTMLInputElement;
  let ecoute: ReturnType<typeof vi.spyOn>;

  const passer = (etat: DocumentVisibilityState) => {
    visibilite = etat;
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    url = '/nutrition/repas';
    visibilite = 'visible';
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    dialog.openDialogs = [];
    activateUpdate.mockReset().mockReturnValue(new Promise(() => {}));
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibilite);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: true,
            versionUpdates,
            unrecoverable,
            activateUpdate,
            checkForUpdate: () => Promise.resolve(false),
          },
        },
        { provide: Dialog, useValue: dialog },
        { provide: NavigationService, useValue: { url: () => url } },
        { provide: NotificationService, useValue: { info: vi.fn() } },
      ],
    });
    champ = document.body.appendChild(document.createElement('input'));
    champ.type = 'file';
    ecoute = vi.spyOn(document, 'addEventListener');
    TestBed.inject(PwaUpdateService).init();
  });

  afterEach(() => {
    champ.remove();
    for (const [type, ecouteur] of ecoute.mock.calls as Parameters<
      Document['addEventListener']
    >[]) {
      document.removeEventListener(type, ecouteur);
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const versionPrete = () => versionUpdates.next({ type: 'VERSION_READY' });

  it('applies a waiting version once the site goes to the background', () => {
    versionPrete();
    expect(activateUpdate).not.toHaveBeenCalled();
    passer('hidden');

    expect(activateUpdate).toHaveBeenCalledOnce();
  });

  it('keeps the page while the camera or the gallery covers it', () => {
    versionPrete();
    champ.click();
    passer('hidden');
    passer('visible');

    expect(activateUpdate).not.toHaveBeenCalled();
  });

  it.each(['change', 'cancel'])('updates again after the photo picker ends with %s', (issue) => {
    versionPrete();
    champ.click();
    passer('hidden');
    passer('visible');
    champ.dispatchEvent(new Event(issue, { bubbles: true }));
    passer('hidden');

    expect(activateUpdate).toHaveBeenCalledOnce();
  });

  it('keeps the page while a sheet is open, a meal being analysed for instance', () => {
    versionPrete();
    dialog.openDialogs = [{}];
    passer('hidden');
    expect(activateUpdate).not.toHaveBeenCalled();
    passer('visible');
    dialog.openDialogs = [];
    passer('hidden');

    expect(activateUpdate).toHaveBeenCalledOnce();
  });

  it('waits for the photo before repairing a damaged cache', () => {
    champ.click();
    unrecoverable.next({});
    expect(activateUpdate).not.toHaveBeenCalled();
    champ.dispatchEvent(new Event('change', { bubbles: true }));
    passer('hidden');

    expect(activateUpdate).toHaveBeenCalledOnce();
  });

  it('never reloads during a workout', () => {
    url = '/session/12';
    versionPrete();
    passer('hidden');

    expect(activateUpdate).not.toHaveBeenCalled();
  });
});
