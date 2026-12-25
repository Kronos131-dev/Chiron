import { afterEach, describe, expect, it, vi } from 'vitest';
import { oublierLesAnciennesVignettes } from './anciennes-vignettes';

describe('oublierLesAnciennesVignettes', () => {
  afterEach(() => void vi.unstubAllGlobals());

  it('efface les anciennes vignettes sans toucher aux autres réserves', async () => {
    const effacer = vi.fn(async () => true);
    vi.stubGlobal('caches', {
      keys: async () => ['achille-studio-A1.js', 'ngsw:/:db:control'],
      delete: effacer,
    });

    await oublierLesAnciennesVignettes();

    expect(effacer.mock.calls).toEqual([['achille-studio-A1.js']]);
  });

  it('laisse l’application démarrer quand le navigateur refuse l’accès', async () => {
    vi.stubGlobal('caches', { keys: () => Promise.reject(new Error('refusé')) });

    await expect(oublierLesAnciennesVignettes()).resolves.toBeUndefined();
  });
});
