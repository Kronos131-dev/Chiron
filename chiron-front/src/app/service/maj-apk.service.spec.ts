import { Dialog } from '@angular/cdk/dialog';
import { Capacitor } from '@capacitor/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogueService } from './dialogue.service';
import { InstallateurApkService } from './installateur-apk.service';
import { MajApkService, versionAInstaller } from './maj-apk.service';
import { NavigationService } from './navigation.service';

const publication = (etiquette: string, digest: string | null = 'sha256:ab') => ({
  tag_name: etiquette,
  assets: [
    { name: 'chiron.apk', browser_download_url: 'https://exemple/chiron.apk', digest, size: 11 },
  ],
});

describe('versionAInstaller', () => {
  it.each([
    ['android-v1.120', '119', '1.120'],
    ['android-v1.120', '120', undefined],
    ['android-v1.99', '100', undefined],
    ['v2.0', '1', undefined],
    ['android-v1.120-beta', '1', undefined],
  ])('%s face à la version %s installée : %s', (etiquette, installee, attendue) => {
    expect(versionAInstaller(publication(etiquette), installee)?.version).toBe(attendue);
  });

  it('montre la version du titre sans changer d étiquette', () => {
    const publiee = { ...publication('android-v1.240'), name: 'Chiron Android 2.0.240' };
    expect(versionAInstaller(publiee, '239')?.version).toBe('2.0.240');
    expect(versionAInstaller(publiee, '240')).toBeNull();
  });

  it('attend que le fichier et son empreinte soient publiés', () => {
    expect(versionAInstaller(publication('android-v1.120', null), '1')).toBeNull();
    expect(versionAInstaller({ tag_name: 'android-v1.120', assets: [] }, '1')).toBeNull();
  });
});

describe('MajApkService', () => {
  const fermeture = new Subject<boolean | undefined>();
  const ouvrirFeuille = vi.fn(() => ({ closed: fermeture }));
  let url: string;
  let derniere: string;
  let service: MajApkService;

  beforeEach(() => {
    localStorage.clear();
    ouvrirFeuille.mockClear();
    url = '/';
    derniere = 'android-v1.210';
    vi.stubGlobal('fetch', () =>
      Promise.resolve({ ok: true, json: () => Promise.resolve(publication(derniere)) }),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: InstallateurApkService,
          useValue: { versionInstallee: () => Promise.resolve('209') },
        },
        { provide: DialogueService, useValue: { ouvrirFeuille } },
        { provide: Dialog, useValue: { openDialogs: [] } },
        {
          provide: NavigationService,
          useValue: { url: () => url, premierEcran: Promise.resolve() },
        },
      ],
    });
    service = TestBed.inject(MajApkService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('propose la nouvelle version, puis se tait un jour après un refus', async () => {
    await service.verifier();
    expect(ouvrirFeuille).toHaveBeenCalledOnce();

    fermeture.next(undefined);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3_600_000);
    await service.verifier();
    expect(ouvrirFeuille).toHaveBeenCalledOnce();

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 86_400_000);
    await service.verifier();
    expect(ouvrirFeuille).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it('propose une version plus récente malgré le refus de la précédente', async () => {
    await service.verifier();
    fermeture.next(false);
    derniere = 'android-v1.211';
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3_600_000);

    await service.verifier();

    expect(ouvrirFeuille).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it('ignore la date seule qu une ancienne version a laissée', async () => {
    localStorage.setItem('chiron.majApkRefusee', String(Date.now()));

    await service.verifier();

    expect(ouvrirFeuille).toHaveBeenCalledOnce();
  });

  it('propose une version publiée pendant que l application reste ouverte', async () => {
    vi.useFakeTimers();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    derniere = 'android-v1.209';
    service.init();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(ouvrirFeuille).not.toHaveBeenCalled();

    derniere = 'android-v1.210';
    await vi.advanceTimersByTimeAsync(600_000);
    await vi.dynamicImportSettled();

    expect(ouvrirFeuille).toHaveBeenCalledOnce();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('attend la fin de la séance', async () => {
    url = '/session/4';
    await service.verifier();
    expect(ouvrirFeuille).not.toHaveBeenCalled();

    url = '/';
    await service.verifier();
    expect(ouvrirFeuille).toHaveBeenCalledOnce();
  });
});
