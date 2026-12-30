import type { Statue } from '../../../shared/statue';

export interface Lumieres {
  ciel: number;
  soleil: number;
  reflets: number;
}

export interface Patine {
  statue: Statue;
  sculptee: boolean;
  lumieres: Lumieres;
  peindre: string;
  rugosite: string;
  metal: string;
  relever: string;
  rougeoyer: string;
  ombrer?: string;
}

export const DECLARATIONS_DU_FRAGMENT = `
#include <common>
uniform sampler2D metal;
uniform float jambesSerrees;
varying float vChaleur;
varying float vMatiere;
varying float vOmbre;
varying float vTeinte;
varying vec3 vAuRepos;
varying float vVersLAutreJambe;
float creux = 1.;
float grain(vec3 p) {
  vec3 c = floor(p);
  vec3 f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 h = vec4(0., 1., 57., 113.);
  float n = dot(c, h.yzw);
  vec4 a = fract(sin(vec4(n, n + 1., n + 57., n + 58.)) * 43758.5453);
  vec4 b = fract(sin(vec4(n, n + 1., n + 57., n + 58.) + 113.) * 43758.5453);
  vec4 m = mix(a, b, f.z);
  return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
}`;

// WHY: les deux faces de l'étoffe se dessinent. Vue de dos ou rasante, une normale interpolée pointe
// parfois derrière la surface : on revient alors vers celle de la facette.
export const REDRESSER_LA_NORMALE = `
vec3 facette = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
normal = normalize(mix(facette, normal, smoothstep(-.3, .02, dot(normal, normalize(vViewPosition)))));`;
