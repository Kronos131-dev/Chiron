import { describe, expect, it } from 'vitest';
import { exerciceDeLaFiche, passageEntre } from './passage-ecrans';

describe('passageEntre', () => {
  it('suit l ordre des onglets', () => {
    expect(passageEntre('/', '/nutrition', false)).toBe('suivant');
    expect(passageEntre('/agora', '/programme', false)).toBe('precedent');
    expect(passageEntre('/fitbit', '/agora', false)).toBe('suivant');
    expect(passageEntre('/nutrition', '/fitbit', false)).toBe('precedent');
  });

  it('suit l ordre des sections dans un onglet', () => {
    expect(passageEntre('/programme', '/bibliotheque', false)).toBe('suivant');
    expect(passageEntre('/nutrition/objectifs', '/nutrition', false)).toBe('precedent');
  });

  it('ouvre Progrès comme un détail, puis glisse entre ses sections', () => {
    expect(passageEntre('/nutrition', '/statistics', false)).toBe('avance');
    expect(passageEntre('/statistics', '/', false)).toBe('retour');
    expect(passageEntre('/statistics', '/tresor', false)).toBe('suivant');
  });

  it('avance vers un détail et en revient', () => {
    expect(passageEntre('/bibliotheque', '/exercice/12', false)).toBe('avance');
    expect(passageEntre('/exercice/12', '/bibliotheque', true)).toBe('retour');
  });

  it('entre dans la séance et en ressort par le même chemin', () => {
    expect(passageEntre('/programme', '/session/144', false)).toBe('immersion');
    expect(passageEntre('/session/144', '/', false)).toBe('emersion');
    expect(passageEntre('/journal', '/session/9?from=journal', false)).toBe('avance');
  });

  it('ne bouge pas quand seuls les paramètres changent', () => {
    expect(passageEntre('/nutrition?jour=1', '/nutrition?jour=2', false)).toBeNull();
  });
});

describe('exerciceDeLaFiche', () => {
  it('ne reconnaît que la fiche d un exercice', () => {
    expect(exerciceDeLaFiche('/exercice/12?x=1')).toBe('12');
    expect(exerciceDeLaFiche('/bibliotheque')).toBeNull();
  });
});
