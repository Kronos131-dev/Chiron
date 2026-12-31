import {
  DataTexture,
  MathUtils,
  Matrix4,
  NearestFilter,
  NoColorSpace,
  Quaternion,
  Vector3,
} from 'three';
import { LARGEUR_DE_LA_TEXTURE, TEXELS_PAR_CORRECTIF } from './decodage';
import type { CorpsPose, Cote } from './pose';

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
  correctifs: Uint8Array;
}

// WHY: ces correctifs ont été appris sur un buste d'un seul bloc. La peau du tronc suit désormais
// vertèbre par vertèbre la répartition du squelette MHR : lui ajouter en plus la correction de l'ancien
// bloc la déplacerait deux fois, de quatre centimètres sous un pont. Le tronc se dit donc au repos.
const TRONC_AU_REPOS = [0, 0, 0];

// WHY: menton rentré sur un banc, la tête se baisse plus que dans tout ce que ces correctifs ont appris.
// Prolongés au-delà, ils plissent la gorge au lieu de l'arrondir.
const TETE_LA_PLUS_BAISSEE_APPRISE = -0.41;

// WHY: les coefficients de régression ont été appris sur ces traits, dans cet ordre exact
// (atelier 3d/chair/c4_correctifs.py). En changer un seul déforme le corps sans lever d'erreur.
function traitsDuHaut(pose: Pick<CorpsPose, 'os'>, cote: Cote): number[] {
  const tete = relative(pose, 'thorax', 'tete', cote);
  return [
    ...relative(pose, 'thorax', `brasBas${cote}`, cote),
    ...relative(pose, `brasBas${cote}`, `avantHaut${cote}`, cote).slice(3, 6),
    relative(pose, `avantHaut${cote}`, `avantBas${cote}`, cote)[2],
    ...TRONC_AU_REPOS,
    Math.max(tete[5], TETE_LA_PLUS_BAISSEE_APPRISE),
  ];
}

function traitsDuBas(pose: Pick<CorpsPose, 'os'>, cote: Cote): number[] {
  const autre: Cote = cote === 'D' ? 'G' : 'D';
  return [
    ...relative(pose, 'bassin', `cuisseBas${cote}`, cote),
    ...relative(pose, `cuisseBas${cote}`, `jambe${cote}`, cote).slice(3, 6),
    relative(pose, `jambe${cote}`, `pied${cote}`, cote)[5],
    ...TRONC_AU_REPOS,
    ...relative(pose, 'bassin', `cuisseBas${autre}`, cote).slice(3, 6),
  ];
}

function relative(
  { os }: Pick<CorpsPose, 'os'>,
  amont: string,
  aval: string,
  cote: Cote,
): number[] {
  const rotation = new Quaternion()
    .copy(os.get(amont)!.rotation)
    .invert()
    .multiply(os.get(aval)!.rotation);
  const m = new Matrix4().makeRotationFromQuaternion(rotation).elements;
  const s = cote === 'G' ? -1 : 1;
  return [m[0], m[4] * s, m[8] * s, m[1] * s, m[5], m[9], m[2] * s, m[6], m[10]];
}

// WHY: ce calcul se refait à chaque image du lecteur, et c'est le plus lourd de tous. Il écrit donc dans
// un tableau réservé une fois pour toutes, sans rien laisser à ramasser derrière lui.
export function regresser(
  { moyenne, ecart, portee, centres, poids }: Noyaux,
  traits: number[],
  sortie: number[],
  depuis: number,
  composantes: number,
): void {
  const ajouter = (entree: number, ligne: ArrayLike<number>) => {
    for (let k = 0; k < composantes; k++) sortie[depuis + k] += entree * ligne[k];
  };
  sortie.fill(0, depuis, depuis + composantes);
  traits.forEach((trait, i) => (traits[i] = (trait - moyenne[i]) / ecart[i]));
  centres.forEach((centre, rang) => {
    let carre = 0;
    for (let i = 0; i < traits.length; i++) carre += (traits[i] - centre[i]) ** 2;
    ajouter(Math.exp(-carre / (2 * portee * portee)), poids[rang]);
  });
  traits.forEach((trait, i) => ajouter(trait, poids[centres.length + i]));
  ajouter(1, poids[centres.length + traits.length]);
}

export function calculerLesCoefficients(
  { haut, bas, composantes }: Chair,
  pose: Pick<CorpsPose, 'os'>,
  sortie: number[],
): void {
  (['D', 'G'] as const).forEach((cote, rang) => {
    const depuis = rang * 2 * composantes;
    regresser(haut, traitsDuHaut(pose, cote), sortie, depuis, composantes);
    regresser(bas, traitsDuBas(pose, cote), sortie, depuis + composantes, composantes);
  });
}

const OCTETS_PAR_CORRECTIF = 4 * TEXELS_PAR_CORRECTIF;
const LARGEUR_DE_LA_COUTURE = 0.05;
// WHY: les deux moitiés du corps sont corrigées en miroir. Au milieu exact, tout écart de côté se
// contredirait d'une moitié à l'autre et tracerait un trait du sternum au nombril : il s'y éteint.
const LARGEUR_DU_MILIEU = 0.025;
const PLEINE_AMPLITUDE = 127;
const ZERO_DE_L_OCTET = 128;

// WHY: jumeau du nuanceur ci-dessous. Un corps s'appuie sur la peau que l'on voit, correctifs compris :
// sans eux, une omoplate mesurée au contact du banc y entrait de trois centimètres à l'écran.
export function corrigerUnPoint(
  { composantes, sommets, amplitudes, correctifs }: Chair,
  coefficients: number[],
  { sommet, region }: { sommet: number; region: number },
  point: Vector3,
): void {
  if (!region) return;
  const gauche = sommet >= sommets;
  const zone = region === 1 ? 0 : composantes;
  const propre = MathUtils.smoothstep(Math.abs(point.x), 0, LARGEUR_DE_LA_COUTURE) * 0.5 + 0.5;
  const ecart = [0, 0, 0];
  for (let k = 0; k < composantes; k++) {
    const droite = coefficients[zone + k];
    const autre = coefficients[composantes * 2 + zone + k];
    const coefficient = gauche
      ? MathUtils.lerp(droite, autre, propre)
      : MathUtils.lerp(autre, droite, propre);
    const pas = (coefficient * amplitudes[zone + k]) / PLEINE_AMPLITUDE;
    const lieu = ((sommet % sommets) * composantes + k) * OCTETS_PAR_CORRECTIF;
    for (let axe = 0; axe < 3; axe++)
      ecart[axe] += (correctifs[lieu + axe] - ZERO_DE_L_OCTET) * pas;
  }
  const loinDuMilieu = MathUtils.smoothstep(Math.abs(point.x), 0, LARGEUR_DU_MILIEU);
  point.x += (gauche ? -ecart[0] : ecart[0]) * loinDuMilieu;
  point.y += ecart[1];
  point.z += ecart[2];
}

export function textureDesCorrectifs({ correctifs }: Chair): DataTexture {
  const texture = new DataTexture(
    correctifs,
    LARGEUR_DE_LA_TEXTURE,
    correctifs.length / (4 * LARGEUR_DE_LA_TEXTURE),
  );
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
  float propre = smoothstep(0., ${LARGEUR_DE_LA_COUTURE}, abs(position.x)) * .5 + .5;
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
  float miroir = (gauche ? -1. : 1.) * smoothstep(0., ${LARGEUR_DU_MILIEU}, abs(position.x));
  lieu += dl * vec3(miroir, 1., 1.);
  float ampleur = length(dn);
  dn *= ampleur > 0. ? ${REDRESSEMENT_MAX.toFixed(2)} * tanh(ampleur / ${REDRESSEMENT_MAX.toFixed(2)}) / ampleur : 0.;
  normale = normalize(normale + dn * vec3(miroir, 1., 1.));
}`;
}
