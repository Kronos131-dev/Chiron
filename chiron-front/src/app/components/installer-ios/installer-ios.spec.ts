import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app.routes';
import { I18nService } from '../../service/i18n.service';
import { montreLaNavigation } from '../../shared/navigation';
import { InstallerIos } from './installer-ios';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15';
const SAFARI_18 = `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`;
const SAFARI_26 = `${IPHONE} Version/26.2 Mobile/15E148 Safari/604.1`;
const SAFARI_27 = `${IPHONE} Version/27.0 Mobile/15E148 Safari/604.1`;
const INSTAGRAM = `${IPHONE} Mobile/22G100 Instagram 400.0.0`;
const ANDROID = 'Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36';

function seFairePasserPour(signature: string): void {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(signature);
}

function afficher(signature: string): HTMLElement {
  seFairePasserPour(signature);
  TestBed.inject(I18nService).lang.set('fr');
  const fixture = TestBed.createComponent(InstallerIos);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const etapes = (page: HTMLElement) =>
  [...page.querySelectorAll('li')].map((etape) => etape.textContent!.replace(/\s+/g, ' ').trim());

describe('InstallerIos', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'standalone');
  });

  it('commence par le bouton que montre cette version de Safari', () => {
    expect(etapes(afficher(SAFARI_18))[0]).toContain('En bas, au milieu');
    expect(etapes(afficher(SAFARI_26))[0]).toContain('trois points');
    expect(etapes(afficher(SAFARI_27))[0]).toContain('trois lignes');
  });

  it('annonce autant de touches qu elle montre d étapes', () => {
    for (const signature of [SAFARI_18, SAFARI_26, SAFARI_27]) {
      const page = afficher(signature);
      const annonce = page.textContent!.replace(/\u00a0/g, ' ');
      expect(annonce).toContain(`En ${etapes(page).length} touches`);
    }
  });

  it('renvoie vers Safari depuis une autre application', () => {
    const page = afficher(INSTAGRAM);
    expect(etapes(page)).toEqual([]);
    expect(page.querySelector('a')!.getAttribute('href')).toBe(
      `x-safari-${window.location.origin}/ios`,
    );
  });

  it('copie l adresse quand rien ne s ouvre', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      userAgent: INSTAGRAM,
      maxTouchPoints: 5,
      clipboard: { writeText },
    });
    const fixture = TestBed.createComponent(InstallerIos);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Lien copié');
    });
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ios`);
    vi.unstubAllGlobals();
  });

  it('donne l APK à un téléphone Android', () => {
    expect(afficher(ANDROID).querySelector('a')!.getAttribute('href')).toBe('/chiron.apk');
  });

  it('s ouvre sans être connecté et sans la barre d onglets', async () => {
    seFairePasserPour(SAFARI_27);
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/ios', InstallerIos);
    expect(TestBed.inject(Router).url).toBe('/ios');
    expect(montreLaNavigation('/ios')).toBe(false);
  });

  it('laisse entrer dans l application celui qui l a déjà installée', async () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/ios');
    expect(TestBed.inject(Router).url).not.toContain('/ios');
  });
});
