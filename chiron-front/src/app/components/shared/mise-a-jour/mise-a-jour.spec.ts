import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InstallateurApkService } from '../../../service/installateur-apk.service';
import { MiseAJour } from './mise-a-jour';

describe('MiseAJour', () => {
  let fixture: ComponentFixture<MiseAJour>;
  const reference = { close: vi.fn() };
  const installer = vi.fn();
  const version = { version: '1.210', url: 'u', empreinte: 'e', octets: 11_197_374 };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    reference.close.mockReset();
    installer.mockReset();
    TestBed.configureTestingModule({
      imports: [MiseAJour],
      providers: [
        { provide: DialogRef, useValue: reference },
        { provide: DIALOG_DATA, useValue: version },
        { provide: InstallateurApkService, useValue: { installer } },
      ],
    });
    fixture = TestBed.createComponent(MiseAJour);
    fixture.detectChanges();
  });

  const texte = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');

  async function toucher(nom: string): Promise<void> {
    const boutons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    [...boutons].find((bouton) => bouton.textContent!.trim() === nom)!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('télécharge la version annoncée et se ferme quand Android prend la main', async () => {
    installer.mockResolvedValue(undefined);
    expect(texte()).toContain('Version 1.210, 11 Mo');

    await toucher('Installer');

    expect(installer).toHaveBeenCalledWith(version, expect.any(Function));
    expect(reference.close).toHaveBeenCalledWith(true);
  });

  it("explique l'autorisation manquante et laisse réessayer", async () => {
    installer.mockRejectedValue({ code: 'AUTORISATION' });

    await toucher('Installer');

    expect(texte()).toContain('autoriser Chiron');
    expect(reference.close).not.toHaveBeenCalled();
  });

  it('propose le navigateur quand le téléchargement échoue', async () => {
    installer.mockRejectedValue({ code: 'TELECHARGEMENT' });

    await toucher('Installer');

    expect(texte()).toContain('Télécharger avec le navigateur');
  });
});
