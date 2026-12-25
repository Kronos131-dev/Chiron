const MUSCLES_MAX = 16;
export const ETINCELLES = 110;

export const PLEIN_CADRE = `#version 300 es
uniform float sens;
out vec2 uv;
void main() {
  vec2 coin = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(coin.x, sens > 0. ? coin.y : 1. - coin.y);
  gl_Position = vec4(coin * 2. - 1., 0., 1.);
}`;

export const FONDRE_LES_MUSCLES = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray muscles;
uniform vec2 braises[${MUSCLES_MAX}];
uniform int nombre;
in vec2 uv;
out vec4 chaleur;
void main() {
  float somme = 0.;
  for (int rang = 0; rang < nombre; rang++) {
    float braise = texture(muscles, vec3(uv, float(rang))).r;
    somme += pow(braise, mix(3.2, 1., braises[rang].y)) * braises[rang].x;
  }
  chaleur = vec4(somme);
}`;

export const FAIRE_ROUGEOYER = `#version 300 es
precision highp float;
uniform sampler2D chaleur;
uniform sampler2D metal;
uniform vec2 taille;
uniform float instant;
uniform float vivacite;
in vec2 uv;
out vec4 couleur;

float alea(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float bruit(vec2 p) {
  vec2 c = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(alea(c), alea(c + vec2(1., 0.)), f.x),
    mix(alea(c + vec2(0., 1.)), alea(c + vec2(1., 1.)), f.x),
    f.y
  );
}

float flou(float niveau) {
  vec2 mailles = max(vec2(1.), floor(taille / exp2(niveau)));
  vec2 p = uv * mailles - .5;
  vec2 f = fract(p);
  p -= f;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6.;
  vec2 w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  vec2 w3 = f3 / 6.;
  vec2 w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 h0 = (p - .5 + w1 / g0) / mailles;
  vec2 h1 = (p + 1.5 + w3 / g1) / mailles;
  float haut = g0.x * textureLod(chaleur, vec2(h0.x, h0.y), niveau).r
    + g1.x * textureLod(chaleur, vec2(h1.x, h0.y), niveau).r;
  float bas = g0.x * textureLod(chaleur, vec2(h0.x, h1.y), niveau).r
    + g1.x * textureLod(chaleur, vec2(h1.x, h1.y), niveau).r;
  return g0.y * haut + g1.y * bas;
}

vec3 rougeoiement(float t) {
  return texture(metal, vec2(clamp(t, .002, .998), .5)).rgb;
}

void main() {
  float souffle = bruit(uv * vec2(6., 7.) + vec2(0., instant * .32)) * .6
    + bruit(uv * 15. + vec2(instant * .18, instant * .5)) * .4;
  float vie = 1. + vivacite * (.26 * (souffle - .5) + .035 * sin(instant * 1.25));
  float coeur = texture(chaleur, uv).r * vie;
  float halo = (flou(4.) * .45 + flou(5.) * .4 + flou(6.) * .4) * vie;
  vec3 lumiere = 1. - (1. - rougeoiement(coeur)) * (1. - rougeoiement(halo * .72) * .62);
  float voile = max(smoothstep(.06, .5, coeur) * .82, dot(lumiere, vec3(.45, .4, .15)) * .8);
  couleur = vec4(lumiere, voile);
}`;

export const ENVOLER_LES_ETINCELLES = `#version 300 es
uniform sampler2D chaleur;
uniform float instant;
uniform float grain;
uniform float vivacite;
out float eclat;
float alea(float n) {
  return fract(sin(n * 78.233) * 43758.5453);
}
void main() {
  float n = float(gl_VertexID) + 1.;
  float vie = instant / (3.2 + 3.4 * alea(n + .31)) + alea(n + .71);
  float cycle = floor(vie);
  float age = fract(vie);
  vec2 foyer = vec2(alea(n * 1.3 + cycle * 17.3), alea(n * 1.7 + cycle * 29.1));
  float source = textureLod(chaleur, foyer, 3.).r;
  float montee = age * (.12 + .2 * alea(n + 5.));
  vec2 p = foyer - vec2(sin(age * 6. + n) * .012 + (alea(n + 3.) - .5) * .07 * age, montee);
  eclat = vivacite * smoothstep(.42, .75, source)
    * smoothstep(0., .1, age) * (1. - smoothstep(.5, 1., age));
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
  gl_PointSize = grain * (1. + 1.8 * alea(n + 9.)) * (1. - .5 * age);
}`;

export const PEINDRE_UNE_ETINCELLE = `#version 300 es
precision mediump float;
in float eclat;
out vec4 couleur;
void main() {
  float rayon = length(gl_PointCoord - .5) * 2.;
  float force = smoothstep(1., .1, rayon) * eclat;
  couleur = vec4(mix(vec3(1., .42, .1), vec3(1., .86, .6), force) * force, 0.);
}`;
