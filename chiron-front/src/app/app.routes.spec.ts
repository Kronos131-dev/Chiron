import { expect, it } from 'vitest';
import { routes } from './app.routes';

it('mène l ancienne page des recettes à celle des repas', () => {
  expect(routes.find(({ path }) => path === 'nutrition/recettes')?.redirectTo).toBe(
    'nutrition/repas',
  );
  expect(routes.some(({ path }) => path === 'nutrition/repas')).toBe(true);
});
