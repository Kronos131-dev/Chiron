const MUSCLES_MAX = 16;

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
in vec2 uv;
out vec4 couleur;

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
  float coeur = texture(chaleur, uv).r;
  float halo = flou(4.) * .45 + flou(5.) * .4 + flou(6.) * .4;
  vec3 lumiere = 1. - (1. - rougeoiement(coeur)) * (1. - rougeoiement(halo * .72) * .62);
  float voile = max(smoothstep(.06, .5, coeur) * .82, dot(lumiere, vec3(.45, .4, .15)) * .8);
  couleur = vec4(lumiere, voile);
}`;
