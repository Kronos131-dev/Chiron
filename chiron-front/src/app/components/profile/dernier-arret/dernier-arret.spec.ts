import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArretsService } from '../../../service/arrets.service';
import { I18nService } from '../../../service/i18n.service';
import { DernierArret } from './dernier-arret';

describe('DernierArret', () => {
  let fixture: ComponentFixture<DernierArret>;
  const arrets = { dernier: vi.fn(), oublier: vi.fn() };

  async function ouvrir(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [DernierArret],
      providers: [{ provide: ArretsService, useValue: arrets }],
    });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(DernierArret);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  beforeEach(() => {
    arrets.dernier.mockReset();
    arrets.oublier.mockReset();
  });

  it('ne montre rien quand l’app ne s’est pas fermée toute seule', async () => {
    arrets.dernier.mockResolvedValue(null);

    expect((await ouvrir()).textContent!.trim()).toBe('');
  });

  it('dit pourquoi l’app s’est fermée, copie le détail puis s’efface', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const moment = Date.UTC(2026, 11, 25, 10);
    arrets.dernier.mockResolvedValue({ raison: 'crash', moment, detail: 'SecurityException' });
    const carte = await ouvrir();
    expect(carte.textContent).toContain('Une erreur dans Chiron.');

    carte.querySelector('button')!.click();
    await vi.waitFor(() => expect(arrets.oublier).toHaveBeenCalledOnce());
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith('crash\n2026-12-25T10:00:00.000Z\nSecurityException');
    expect(carte.textContent!.trim()).toBe('');
  });
});
