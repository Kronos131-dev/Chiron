import type { BufferAttribute, BufferGeometry } from 'three';
import type { MainPosee } from './pose';

const DETOUR_PAR_LE_RELACHEMENT = 1.4;

type Fermeture = Pick<MainPosee, 'poing' | 'souple'>;

// WHY: mêler tout droit une main ouverte et un poing fait passer les doigts à travers la paume. Une vraie
// main se relâche d'abord, puis se referme : le mélange fait donc le même détour.
export function doserLaMain({ poing, souple }: Fermeture): [souple: number, poing: number] {
  const ouverte = Math.max(0, 1 - poing - souple);
  const detour = DETOUR_PAR_LE_RELACHEMENT * Math.min(poing * ouverte, poing / 2, ouverte / 2);
  return [souple + 2 * detour, poing - detour];
}

export function silhouetteDeLaMain(main: BufferGeometry, fermeture: Fermeture): BufferAttribute {
  const [souple, poing] = doserLaMain(fermeture);
  const ouverte = 1 - souple - poing;
  const [relachee, fermee] = main.morphAttributes.position as BufferAttribute[];
  if (ouverte >= Math.max(souple, poing)) return main.getAttribute('position') as BufferAttribute;
  return souple > poing ? relachee : fermee;
}
