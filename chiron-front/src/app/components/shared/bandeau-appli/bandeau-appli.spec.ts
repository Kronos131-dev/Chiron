import { Capacitor } from '@capacitor/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../service/i18n.service';
import { BandeauAppli } from './bandeau-appli';

const ANDROID = 'Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/26.2 Mobile/15E148 Safari/604.1';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/143.0 Safari/537.36';
const JOUR_MS = 86_400_000;

function afficher(signature: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(signature);
  TestBed.inject(I18nService).lang.set('fr');
  const fixture = TestBed.createComponent(BandeauAppli);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    page,
    lien: () => page.querySelector('a')?.getAttribute('href') ?? null,
  };
}

describe('BandeauAppli', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'standalone');
  });

  it('mène un Android à l APK', () => {
    const { page, lien } = afficher(ANDROID);
    expect(lien()).toBe('/chiron.apk');
    expect(page.textContent).toContain('Android');
  });

  it('mène un iPhone au mode d emploi', () => {
    const { page, lien } = afficher(IPHONE);
    expect(lien()).toBe('/ios');
    expect(page.textContent).toContain('iPhone');
  });

  it('se tait sur un ordinateur', () => {
    expect(afficher(WINDOWS).lien()).toBeNull();
  });

  it('se tait dans l application Android', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    expect(afficher(ANDROID).lien()).toBeNull();
  });

  it('se tait une fois Chiron posé sur l écran d accueil', () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    expect(afficher(IPHONE).lien()).toBeNull();
  });

  it('disparaît à la croix et ne revient qu après un mois', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { fixture, page, lien } = afficher(ANDROID);
    page.querySelector('button')!.click();
    fixture.detectChanges();
    expect(lien()).toBeNull();

    vi.setSystemTime(Date.now() + 29 * JOUR_MS);
    expect(afficher(ANDROID).lien()).toBeNull();

    vi.setSystemTime(Date.now() + 2 * JOUR_MS);
    expect(afficher(ANDROID).lien()).toBe('/chiron.apk');
  });
});
