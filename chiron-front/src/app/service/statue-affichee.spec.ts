import { beforeEach, describe, expect, it } from 'vitest';
import { StatueAffichee } from './statue-affichee';

describe('StatueAffichee', () => {
  beforeEach(() => localStorage.clear());

  it('montre Achille tant que le téléphone ne connaît personne', () => {
    expect(new StatueAffichee().statue()).toBe('achille');
  });

  it('retrouve à la réouverture la dernière statue montrée', () => {
    new StatueAffichee().montrer('atalante');

    expect(new StatueAffichee().statue()).toBe('atalante');
  });

  it('ignore une valeur gardée qu’elle ne connaît pas', () => {
    localStorage.setItem('chiron.statue', 'hercule');

    expect(new StatueAffichee().statue()).toBe('achille');
  });
});
