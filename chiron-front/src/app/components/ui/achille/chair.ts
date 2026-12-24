import { DataTexture, Matrix4, NearestFilter, NoColorSpace, Quaternion } from 'three';
import { CorpsPose, Cote } from './pose';

const LARGEUR_DE_LA_TEXTURE = 2048;
const OCTETS_PAR_SOMMET = 6;
const TEXELS_PAR_CORRECTIF = 2;

// WHY: bras au zénith, la régression sort de ce qu'elle a appris et retourne les normales de
// l'aisselle, qui vire au blanc. Mesuré sur la peau posée : bornées à 0,4, il en reste neuf
// retournées au lieu de trois cents.
const REDRESSEMENT_MAX = 0.4;

export interface Noyaux {
  moyenne: number[];
  ecart: number[];
  portee: number;
  centres: number[][];
  poids: number[][];
}

export interface Chair {
  composantes: number;
  sommets: number;
  amplitudes: number[];
  pentes: number[];
  haut: Noyaux;
  bas: Noyaux;
  champs: Int8Array;
  region: Uint8Array;
}

// WHY: les coefficients de régression ont été appris sur ces traits, dans cet ordre exact
// (atelier 3d/chair/c4_correctifs.py). En changer un seul déforme le corps sans lever d'erreur.
function traitsDuHaut(pose: CorpsPose, cote: Cote): number[] {
  const tete = relative(pose, 'thorax', 'tete', cote);
  const buste = relative(pose, 'bassin', 'thorax', cote);
  return [
    ...relative(pose, 'thorax', `brasBas${cote}`, cote),
    ...relative(pose, `brasBas${cote}`, `avantHaut${cote}`, cote).slice(3, 6),
    relative(pose, `avantHaut${cote}`, `avantBas${cote}`, cote)[2],
    buste[1],
    buste[2],
    buste[5],
    tete[5],
  ];
}

function traitsDuBas(pose: CorpsPose, cote: Cote): number[] {
  const buste = relative(pose, 'bassin', 'thorax', cote);
  const autre: Cote = cote === 'D' ? 'G' : 'D';
  return [
    ...relative(pose, 'bassin', `cuisseBas${cote}`, cote),
    ...relative(pose, `cuisseBas${cote}`, `jambe${cote}`, cote).slice(3, 6),
    relative(pose, `jambe${cote}`, `pied${cote}`, cote)[5],
    buste[1],
    buste[2],
    buste[5],
    ...relative(pose, 'bassin', `cuisseBas${autre}`, cote).slice(3, 6),
  ];
}

function relative({ os }: CorpsPose, amont: string, aval: string, cote: Cote): number[] {
  const rotation = new Quaternion()
    .copy(os.get(amont)!.rotation)
    .invert()
    .multiply(os.get(aval)!.rotation);
  const m = new Matrix4().makeRotationFromQuaternion(rotation).elements;
  const s = cote === 'G' ? -1 : 1;
  return [m[0], m[4] * s, m[8] * s, m[1] * s, m[5], m[9], m[2] * s, m[6], m[10]];
}

export function regresser(noyaux: Noyaux, traits: number[], composantes: number): number[] {
  const { moyenne, ecart, portee, centres, poids } = noyaux;
  const x = traits.map((trait, i) => (trait - moyenne[i]) / ecart[i]);
  const reponses = centres.map((centre) => {
    const carre = centre.reduce((somme, valeur, i) => somme + (x[i] - valeur) ** 2, 0);
    return Math.exp(-carre / (2 * portee * portee));
  });
  const entrees = [...reponses, ...x, 1];
  return Array.from({ length: composantes }, (_, k) =>
    entrees.reduce((somme, entree, i) => somme + entree * poids[i][k], 0),
  );
}

export function coefficients({ haut, bas, composantes }: Chair, pose: CorpsPose): number[] {
  return (['D', 'G'] as const).flatMap((cote) => [
    ...regresser(haut, traitsDuHaut(pose, cote), composantes),
    ...regresser(bas, traitsDuBas(pose, cote), composantes),
  ]);
}

export function textureDesCorrectifs({ champs, sommets, composantes }: Chair): DataTexture {
  const texels = sommets * composantes * TEXELS_PAR_CORRECTIF;
  const hauteur = Math.ceil(texels / LARGEUR_DE_LA_TEXTURE);
  const donnees = new Uint8Array(LARGEUR_DE_LA_TEXTURE * hauteur * 4).fill(128);
  for (let sommet = 0; sommet < sommets; sommet++) {
    for (let k = 0; k < composantes; k++) {
      const source = (k * sommets + sommet) * OCTETS_PAR_SOMMET;
      const but = (sommet * composantes + k) * TEXELS_PAR_CORRECTIF * 4;
      for (let i = 0; i < OCTETS_PAR_SOMMET; i++) donnees[but + i] = champs[source + i] + 128;
    }
  }
  const texture = new DataTexture(donnees, LARGEUR_DE_LA_TEXTURE, hauteur);
  texture.colorSpace = NoColorSpace;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function nuanceurDeLaChair({ composantes, sommets }: Chair): string {
  return `
attribute float region;
uniform highp sampler2D correctifs;
uniform float coefficients[${composantes * 4}];
uniform float amplitudes[${composantes * 2}];
uniform float pentes[${composantes * 2}];
void corriger(inout vec3 lieu, inout vec3 normale) {
  if (region < .5) return;
  int rang = gl_VertexID % ${sommets};
  bool gauche = gl_VertexID >= ${sommets};
  int zone = region < 1.5 ? 0 : ${composantes};
  float propre = smoothstep(0., .05, abs(position.x)) * .5 + .5;
  vec3 dl = vec3(0.);
  vec3 dn = vec3(0.);
  for (int k = 0; k < ${composantes}; k++) {
    float d = coefficients[zone + k];
    float g = coefficients[${composantes * 2} + zone + k];
    float c = gauche ? mix(d, g, propre) : mix(g, d, propre);
    int i = (rang * ${composantes} + k) * ${TEXELS_PAR_CORRECTIF};
    vec4 a = texelFetch(correctifs, ivec2(i % ${LARGEUR_DE_LA_TEXTURE}, i / ${LARGEUR_DE_LA_TEXTURE}), 0) * 255. - 128.;
    i++;
    vec4 b = texelFetch(correctifs, ivec2(i % ${LARGEUR_DE_LA_TEXTURE}, i / ${LARGEUR_DE_LA_TEXTURE}), 0) * 255. - 128.;
    dl += a.xyz * (c * amplitudes[zone + k] / 127.);
    dn += vec3(a.w, b.xy) * (c * pentes[zone + k] / 127.);
  }
  float miroir = gauche ? -1. : 1.;
  lieu += dl * vec3(miroir, 1., 1.);
  float ampleur = length(dn);
  dn *= ampleur > 0. ? ${REDRESSEMENT_MAX.toFixed(2)} * tanh(ampleur / ${REDRESSEMENT_MAX.toFixed(2)}) / ampleur : 0.;
  normale = normalize(normale + dn * vec3(miroir, 1., 1.));
}`;
}
