import type { Geste } from './geste';

type Recettes = Record<string, () => Geste>;
type Carnet<R extends Recettes> = { readonly [Nom in keyof R]: ReturnType<R[Nom]> };
type NomsDe<C> = C extends unknown ? keyof C : never;

// WHY: un geste résout l'équilibre du corps pas à pas. Calculés d'avance, les neuf cents figeaient un
// téléphone plus de deux secondes pour n'en montrer que quelques-uns. Chacun attend donc d'être demandé.
export function differer<R extends Recettes>(recettes: R): Carnet<R> {
  const carnet = {};
  for (const [nom, recette] of Object.entries(recettes)) {
    let geste: Geste | undefined;
    Object.defineProperty(carnet, nom, { enumerable: true, get: () => (geste ??= recette()) });
  }
  return carnet as Carnet<R>;
}

export function reunir<C extends object[]>(...carnets: C): Record<NomsDe<C[number]>, Geste> {
  const reunis = {};
  for (const carnet of carnets) {
    for (const nom of Object.keys(carnet)) {
      const lire = () => (carnet as Record<string, Geste>)[nom];
      Object.defineProperty(reunis, nom, { configurable: true, enumerable: true, get: lire });
    }
  }
  return reunis as Record<NomsDe<C[number]>, Geste>;
}
