import { describe, expect, it } from 'vitest';
import { Phrases, aVoixHaute } from './phrases';

describe('Phrases', () => {
  it('gives each sentence once it is over, wherever the text is cut', () => {
    const phrases = new Phrases();
    const dites = [...'Monte à **82.5 kg**. Repose-toi 3 min !\n- Garde le dos plat'].flatMap(
      (lettre) => phrases.ajouter(lettre),
    );

    expect([...dites, ...phrases.finir()]).toEqual([
      'Monte à 82.5 kg.',
      'Repose-toi 3 min !',
      'Garde le dos plat',
    ]);
    expect(phrases.finir()).toEqual([]);
  });

  it('never reads the formatting aloud', () => {
    expect(aVoixHaute('## Bilan\n1. **Dos** : 3 séries')).toBe('Bilan Dos : 3 séries');
  });
});
