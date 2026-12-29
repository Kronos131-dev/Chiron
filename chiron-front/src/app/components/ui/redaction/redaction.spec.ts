import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { EcouteurVocal } from '../../../service/reconnaissance-vocale';
import { Redaction, Redige } from './redaction';

const micro = { disponible: vi.fn(), demarrer: vi.fn(), arreter: vi.fn() };

describe('Redaction', () => {
  let fixture: ComponentFixture<Redaction>;
  let ecouteur: EcouteurVocal;
  let envois: Redige[];

  beforeEach(() => {
    vi.resetAllMocks();
    micro.disponible.mockResolvedValue(true);
    micro.demarrer.mockImplementation((_: string, e: EcouteurVocal) => (ecouteur = e));
    TestBed.configureTestingModule({ imports: [Redaction] });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(Redaction);
    Object.assign(fixture.componentInstance, { reconnaissance: micro });
    envois = [];
    fixture.componentRef.setInput('invite', 'Parle à Chiron…');
    fixture.componentInstance.envoi.subscribe((redige) => envois.push(redige));
    fixture.detectChanges();
  });

  const saisie = () => fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
  const bouton = (nom: string) =>
    fixture.nativeElement.querySelector(`button[aria-label="${nom}"]`) as HTMLButtonElement | null;
  const ecrire = (texte: string) => {
    saisie().value = texte;
    saisie().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const entree = (options: KeyboardEventInit = {}) =>
    saisie().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ...options }));
  const dicter = async () => {
    bouton('Dicter')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('sends on Enter and empties the field', () => {
    ecrire(' 8 à 80 ');
    entree();
    fixture.detectChanges();

    expect(envois).toEqual([{ texte: '8 à 80', photos: [] }]);
    expect(saisie().value).toBe('');
  });

  it('starts a new line with Shift, and leaves an accent being composed alone', () => {
    ecrire('8 à 80');
    entree({ shiftKey: true });
    entree({ isComposing: true });

    expect(envois).toEqual([]);
  });

  it('keeps the text and offers to stop while the coach is answering', () => {
    fixture.componentRef.setInput('enCours', true);
    ecrire('8 à 80');
    entree();

    expect(envois).toEqual([]);
    expect(saisie().value).toBe('8 à 80');
    expect(bouton('Arrêter')).not.toBeNull();
  });

  it('leaves the dictated text to be read before sending', async () => {
    ecrire('Squat');
    await dicter();
    ecouteur.final('dix répétitions à 80');
    fixture.detectChanges();

    expect(saisie().value).toBe('Squat dix répétitions à 80');
    expect(envois).toEqual([]);
    expect(bouton('Envoyer')).not.toBeNull();
  });

  it('sends a dictated meal at once, unless something was already written', async () => {
    fixture.componentRef.setInput('directe', true);
    await dicter();
    ecouteur.final('deux œufs');
    ecrire('Du riz');
    await dicter();
    ecouteur.final('et une banane');

    expect(envois).toEqual([{ texte: 'deux œufs', photos: [] }]);
    fixture.detectChanges();
    expect(saisie().value).toBe('Du riz et une banane');
  });

  it('sends photos without a word, and lets one be taken back', () => {
    fixture.componentRef.setInput('photos', ['data:1', 'data:2']);
    fixture.detectChanges();
    bouton('Retirer la photo')!.click();
    entree();
    fixture.detectChanges();

    expect(envois).toEqual([{ texte: '', photos: ['data:2'] }]);
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('stops offering the camera at three photos', () => {
    expect(bouton('Photographier un repas')).not.toBeNull();
    fixture.componentRef.setInput('photos', ['data:1', 'data:2', 'data:3']);
    fixture.detectChanges();

    expect(bouton('Photographier un repas')).toBeNull();
  });

  describe('photos taken on the spot', () => {
    const photographier = async (combien: number) => {
      const champ = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
      const files = Array.from({ length: combien }, () => new File([], 'assiette.jpg'));
      Object.defineProperty(champ, 'files', { configurable: true, value: files });
      champ.dispatchEvent(new Event('change'));
      await vi.waitFor(() => expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalled());
      await fixture.whenStable();
      fixture.detectChanges();
    };

    beforeEach(() => {
      const image = { width: 10, height: 10, close: vi.fn() };
      vi.stubGlobal(
        'createImageBitmap',
        vi.fn(async () => image),
      );
      const toile = HTMLCanvasElement.prototype;
      vi.spyOn(toile, 'getContext').mockReturnValue({ drawImage: vi.fn() } as never);
      vi.spyOn(toile, 'toDataURL').mockReturnValue('data:assiette');
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('sends them at once when nothing else was written', async () => {
      fixture.componentRef.setInput('directe', true);
      await photographier(2);

      expect(envois).toEqual([{ texte: '', photos: ['data:assiette', 'data:assiette'] }]);
    });

    it('waits when words or another photo are already there', async () => {
      fixture.componentRef.setInput('directe', true);
      ecrire('Sans la sauce');
      await photographier(1);

      expect(envois).toEqual([]);
      expect(fixture.nativeElement.querySelector('img')).not.toBeNull();
    });

    it('waits in the chat, where a photo comes with a question', async () => {
      await photographier(1);

      expect(envois).toEqual([]);
    });
  });

  describe('where photos come from', () => {
    const champs = () => [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input'),
    ];
    const ouvrirSur = (tactile: boolean) => {
      vi.stubGlobal('matchMedia', () => ({ matches: tactile }));
      fixture = TestBed.createComponent(Redaction);
      fixture.componentRef.setInput('invite', 'Décris ton repas');
      fixture.componentRef.setInput('enBoutons', true);
      fixture.detectChanges();
    };

    afterEach(() => vi.unstubAllGlobals());

    it('opens the camera itself on a phone, with the gallery beside it', () => {
      ouvrirSur(true);

      expect(champs()[0].getAttribute('capture')).toBe('environment');
      expect(champs()[1].hasAttribute('capture')).toBe(false);
      expect(fixture.nativeElement.textContent).toContain('Galerie');
    });

    it('offers a single way to choose files on a computer', () => {
      ouvrirSur(false);

      expect(champs()[0].hasAttribute('capture')).toBe(false);
      expect(champs()[0].multiple).toBe(true);
      expect(fixture.nativeElement.textContent).not.toContain('Galerie');
    });
  });

  describe('as three buttons', () => {
    const grand = (nom: string) =>
      [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
        (candidat) => candidat.textContent!.trim() === nom,
      );

    beforeEach(() => {
      fixture.componentRef.setInput('directe', true);
      fixture.componentRef.setInput('enBoutons', true);
      fixture.detectChanges();
    });

    it('opens the field to write, then goes back to the buttons once sent', () => {
      expect(saisie()).toBeNull();
      grand('Écrire')!.click();
      fixture.detectChanges();
      expect(document.activeElement).toBe(saisie());
      ecrire('un croissant');
      entree();
      fixture.detectChanges();

      expect(envois).toEqual([{ texte: 'un croissant', photos: [] }]);
      expect(grand('Dicter')).toBeDefined();
    });

    it('keeps the field open when a dictated text is erased to be typed again', async () => {
      grand('Dicter')!.click();
      await fixture.whenStable();
      fixture.detectChanges();
      ecouteur.partiel!('un burger');
      fixture.detectChanges();
      bouton('Arrêter')!.click();
      fixture.detectChanges();
      saisie().dispatchEvent(new Event('focus'));
      ecrire('');

      expect(saisie()).not.toBeNull();
    });

    it('shows the words while they are dictated, and sends them at the end', async () => {
      grand('Dicter')!.click();
      await fixture.whenStable();
      fixture.detectChanges();
      ecouteur.partiel!('un burger');
      fixture.detectChanges();
      expect(saisie().value).toBe('un burger');
      ecouteur.final('un burger et des frites');
      fixture.detectChanges();

      expect(envois).toEqual([{ texte: 'un burger et des frites', photos: [] }]);
      expect(grand('Photo')).toBeDefined();
    });
  });

  it('does not open the microphone when dictation is unavailable', async () => {
    micro.disponible.mockResolvedValue(false);

    await dicter();

    expect(micro.demarrer).not.toHaveBeenCalled();
    expect(bouton('Dicter')).not.toBeNull();
  });

  it('says that nothing was heard, rather than blaming the microphone', async () => {
    const informer = vi.spyOn(TestBed.inject(NotificationService), 'info');
    await dicter();
    ecouteur.erreur('no-speech');
    fixture.detectChanges();

    expect(informer).toHaveBeenCalledWith('Rien entendu. Appuie et parle plus près du micro.');
    expect(bouton('Dicter')).not.toBeNull();
  });

  it('stops listening when the screen is left', () => {
    fixture.destroy();

    expect(micro.arreter).toHaveBeenCalled();
  });
});
