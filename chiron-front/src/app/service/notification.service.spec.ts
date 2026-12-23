import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let notifications: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();
    notifications = TestBed.inject(NotificationService);
  });

  afterEach(() => vi.useRealTimers());

  function textes(): string[] {
    return notifications.visibles().map((notification) => notification.texte);
  }

  it('retire une confirmation toute seule', () => {
    notifications.succes('Séance ajoutée');
    expect(textes()).toEqual(['Séance ajoutée']);

    vi.advanceTimersByTime(5000);

    expect(textes()).toEqual([]);
  });

  it('laisse plus de temps pour lire une erreur ou annuler une action', () => {
    notifications.erreur('Enregistrement impossible');
    notifications.succes('Repas ajouté', { libelle: 'Annuler', executer: vi.fn() });

    vi.advanceTimersByTime(5000);
    expect(textes()).toEqual(['Enregistrement impossible', 'Repas ajouté']);

    vi.advanceTimersByTime(4000);
    expect(textes()).toEqual([]);
  });

  it('n empile jamais plus de trois messages', () => {
    ['un', 'deux', 'trois', 'quatre'].forEach((texte) => notifications.info(texte));

    expect(textes()).toEqual(['deux', 'trois', 'quatre']);
  });
});
