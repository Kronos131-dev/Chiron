import { describe, expect, it } from 'vitest';
import { etapesDeLExecution } from './consignes';

describe('etapesDeLExecution', () => {
  it('suit les lignes quand le texte est découpé', () => {
    expect(etapesDeLExecution('Descends. Freine.\n\n Pousse. ')).toEqual([
      'Descends. Freine.',
      'Pousse.',
    ]);
  });

  it('retombe sur les phrases quand le texte est d’un seul tenant', () => {
    expect(etapesDeLExecution('Descends la barre. Pousse-la.')).toEqual([
      'Descends la barre.',
      'Pousse-la.',
    ]);
  });

  it('ne rend rien d’un texte vide', () => {
    expect(etapesDeLExecution('  ')).toEqual([]);
  });
});
