import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const coquille = vi.hoisted(() => ({ dernierArret: vi.fn(), oublierLArret: vi.fn() }));
vi.mock('@capacitor/core', async (origine) => ({
  ...(await origine<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => coquille,
}));

import { I18nService } from '../../../service/i18n.service';
import { DernierArret } from './dernier-arret';

describe('DernierArret', () => {
  let fixture: ComponentFixture<DernierArret>;

  const ouvrir = async () => {
    TestBed.configureTestingModule({ imports: [DernierArret] });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(DernierArret);
    fixture.detectChanges();
    await vi.waitFor(() => expect(coquille.dernierArret).toHaveBeenCalled());
    await new Promise((suite) => setTimeout(suite));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    coquille.oublierLArret.mockResolvedValue(undefined);
  });

  it('ne montre rien quand l’app ne s’est pas fermée toute seule', async () => {
    coquille.dernierArret.mockResolvedValue({});

    expect((await ouvrir()).textContent!.trim()).toBe('');
  });

  it('dit pourquoi l’app s’est fermée, copie le détail puis s’efface', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const moment = Date.UTC(2026, 11, 25, 10);
    coquille.dernierArret.mockResolvedValue({
      raison: 'crash',
      moment,
      detail: 'SecurityException',
    });
    const carte = await ouvrir();
    expect(carte.textContent).toContain('Une erreur dans Chiron.');

    carte.querySelector('button')!.click();
    await vi.waitFor(() => expect(coquille.oublierLArret).toHaveBeenCalledOnce());
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith('crash\n2026-12-25T10:00:00.000Z\nSecurityException');
    expect(carte.textContent!.trim()).toBe('');
  });
});
