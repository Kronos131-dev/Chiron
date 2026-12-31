import { MathUtils, Vector3 } from 'three';
import type { CorpsPose } from './pose';

export const ligneDuBuste = ({ os }: CorpsPose): Vector3 =>
  os.get('cou')!.position.clone().sub(os.get('bassin')!.position).normalize();

export const enArriere = (posee: CorpsPose): number => {
  const { y, z } = ligneDuBuste(posee);
  return MathUtils.radToDeg(Math.atan2(-z, y));
};

export const epauleDe = ({ os }: CorpsPose) => os.get('brasHautG')!.position;
export const coudeDe = ({ os }: CorpsPose) => os.get('avantHautG')!.position;

export const horsDe = (vecteur: Vector3, axe: Vector3) =>
  vecteur.clone().addScaledVector(axe, -vecteur.dot(axe));

export const pliDuCoude = (posee: CorpsPose): number =>
  MathUtils.radToDeg(
    coudeDe(posee)
      .clone()
      .sub(epauleDe(posee))
      .angleTo(posee.mains.G.poignet.clone().sub(coudeDe(posee))),
  );
