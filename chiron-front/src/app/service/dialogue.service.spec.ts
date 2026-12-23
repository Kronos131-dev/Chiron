import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DialogueService } from './dialogue.service';

describe('DialogueService', () => {
  let dialogue: DialogueService;

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    dialogue = TestBed.inject(DialogueService);
  });

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  async function demander(): Promise<{ reponse: Promise<boolean>; fenetre: HTMLElement }> {
    const reponse = dialogue.confirmer({
      titre: 'Supprimer ce programme ?',
      message: 'Les séances déjà faites restent dans ton journal.',
      action: 'Supprimer',
      danger: true,
    });
    await TestBed.inject(ApplicationRef).whenStable();
    const fenetre = document.querySelector<HTMLElement>('[role="alertdialog"]');
    if (!fenetre) throw new Error('aucune confirmation ouverte');
    return { reponse, fenetre };
  }

  function bouton(fenetre: HTMLElement, libelle: string): HTMLButtonElement {
    const trouve = Array.from(fenetre.querySelectorAll('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
    if (!trouve) throw new Error(`bouton introuvable : ${libelle}`);
    return trouve;
  }

  it('annonce la question et sa conséquence', async () => {
    const { reponse, fenetre } = await demander();

    const message = document.getElementById(fenetre.getAttribute('aria-describedby') ?? '');
    expect(fenetre.textContent).toContain('Supprimer ce programme ?');
    expect(message?.textContent).toContain('restent dans ton journal');

    bouton(fenetre, 'Annuler').click();
    await reponse;
  });

  it('répond oui quand l athlète confirme', async () => {
    const { reponse, fenetre } = await demander();

    bouton(fenetre, 'Supprimer').click();

    expect(await reponse).toBe(true);
  });

  it('répond non quand il ferme sans choisir', async () => {
    const { reponse } = await demander();

    document.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();

    expect(await reponse).toBe(false);
  });
});
