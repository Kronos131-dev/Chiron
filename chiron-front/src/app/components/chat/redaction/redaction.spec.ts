import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nService } from '../../../service/i18n.service';
import { EcouteurVocal } from '../../../service/reconnaissance-vocale';
import { Redaction } from './redaction';

const micro = { disponible: vi.fn(), demarrer: vi.fn(), arreter: vi.fn() };

describe('Redaction', () => {
  let fixture: ComponentFixture<Redaction>;
  let ecouteur: EcouteurVocal;
  let envois: string[];

  beforeEach(() => {
    vi.resetAllMocks();
    micro.disponible.mockResolvedValue(true);
    micro.demarrer.mockImplementation((_: string, e: EcouteurVocal) => (ecouteur = e));
    TestBed.configureTestingModule({ imports: [Redaction] });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(Redaction);
    Object.assign(fixture.componentInstance, { reconnaissance: micro });
    envois = [];
    fixture.componentInstance.envoi.subscribe((texte) => envois.push(texte));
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

    expect(envois).toEqual(['8 à 80']);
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
    expect(bouton('Arrêter la réponse')).not.toBeNull();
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

  it('does not open the microphone when dictation is unavailable', async () => {
    micro.disponible.mockResolvedValue(false);

    await dicter();

    expect(micro.demarrer).not.toHaveBeenCalled();
    expect(bouton('Dicter')).not.toBeNull();
  });

  it('stops listening when the screen is left', () => {
    fixture.destroy();

    expect(micro.arreter).toHaveBeenCalled();
  });
});
