import { BufferGeometry, MathUtils } from 'three';
import type { Muscle } from '../../../shared/statue';

type Lueurs = Partial<Record<Muscle, number>>;
type Voile = (x: number, y: number, z: number) => Lueurs;

const { smoothstep } = MathUtils;
const ETOFFE = 1;

const entre = (valeur: number, [naissance, plein, declin, fin]: number[]): number =>
  smoothstep(valeur, naissance, plein) * (1 - smoothstep(valeur, declin, fin));

function sousLaJupe(etoffe: BufferGeometry): Voile {
  etoffe.computeBoundingBox();
  const { min, max } = etoffe.boundingBox!;
  return (x, y, z) => {
    const versLeDos = Math.abs(Math.atan2(x, z));
    const descente = (max.y - y) / (max.y - min.y);
    return {
      QUADRICEPS: smoothstep(descente, 0.35, 0.9) * (1 - smoothstep(versLeDos, 1.1, 1.7)),
      ABDUCTEURS: entre(versLeDos, [0.9, 1.4, 1.9, 2.3]) * entre(descente, [0.02, 0.2, 0.5, 0.9]),
      FESSIERS: smoothstep(versLeDos, 1.6, 2.15) * smoothstep(descente, 0.04, 0.25),
    };
  };
}

const sousLeBandeau: Voile = (x, _, z) => {
  const surLeDos = smoothstep(-z, 0, 0.05);
  const deCote = smoothstep(Math.abs(x), 0.02, 0.08);
  return { DOS: surLeDos * deCote, TRAPEZES: surLeDos * (1 - deCote) };
};

// WHY: les fessiers travaillent sous la jupe et le grand dorsal sous le bandeau. Une étoffe qui ne laisse
// rien passer montrerait un hip thrust sans un muscle allumé.
function eclairerParDessous(forme: BufferGeometry, muscles: Muscle[], voile: Voile): void {
  const [lieux, matiere, rangs, forces] = ['position', 'matiere', 'muscles', 'forces'].map((nom) =>
    forme.getAttribute(nom),
  );
  for (let i = 0; i < lieux.count; i++) {
    if (Math.round(matiere.getX(i)) !== ETOFFE) continue;
    const lueurs = Object.entries(voile(lieux.getX(i), lieux.getY(i), lieux.getZ(i)))
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2);
    lueurs.forEach(([muscle, force], place) => {
      rangs.setComponent(i, place, muscles.indexOf(muscle as Muscle));
      forces.setComponent(i, place, force);
    });
  }
}

export function eclairerLaJupe(jupe: BufferGeometry, muscles: Muscle[]): void {
  eclairerParDessous(jupe, muscles, sousLaJupe(jupe));
}

export function eclairerLeBandeau(peau: BufferGeometry, muscles: Muscle[]): void {
  eclairerParDessous(peau, muscles, sousLeBandeau);
}
