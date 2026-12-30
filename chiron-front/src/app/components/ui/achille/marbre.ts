import { Patine, REDRESSER_LA_NORMALE } from './patine';

const TAILLER = `
#include <map_fragment>
int piece = int(vMatiere + .5);
bool chair = piece == 0;
bool dorure = piece == 2 || piece == 4;
creux = vOmbre;
float nuage = grain(vAuRepos * 9.) * .55 + grain(vAuRepos * 19.) * .28 + grain(vAuRepos * 41.) * .17;
float tourbillon = grain(vAuRepos * 5.) * .6 + grain(vAuRepos * 11.) * .4;
float veine = abs(grain(vAuRepos * 3.4 + tourbillon * 1.3) * .6 + grain(vAuRepos * 7.3 + tourbillon) * .4 - .5);
vec3 pierre = vec3(.815, .762, .690);
if (piece == 1) pierre = vec3(.885, .855, .800);
if (piece == 3) pierre = mix(vec3(.610, .502, .381), vec3(.150, .100, .066), vTeinte);
if (piece == 5) pierre = vec3(.850, .815, .760);
float short_ = chair && abs(vAuRepos.x) < .30 ? smoothstep(.7900, .7920, vAuRepos.y) * (1. - smoothstep(.950, .952, vAuRepos.y)) : 0.;
float ourlet = chair && abs(vAuRepos.x) < .30 ? smoothstep(.7900, .7920, vAuRepos.y) * (1. - smoothstep(.7960, .7980, vAuRepos.y)) : 0.;
pierre = mix(pierre, vec3(.700, .628, .528), short_);
pierre = mix(pierre, vec3(.560, .470, .350), ourlet);
if (chair) pierre = mix(pierre, vec3(.694, .539, .434), vTeinte);
if (piece == 5) pierre = mix(mix(pierre, vec3(.300, .215, .135), smoothstep(.2, .5, vTeinte)), vec3(.045, .032, .024), smoothstep(.6, .95, vTeinte));
pierre *= mix(vec3(.90, .895, .90), vec3(1.), smoothstep(0., .035, veine) * .55 + .45);
pierre *= .955 + .09 * nuage;
vec3 or_ = piece == 2 ? vec3(.694, .352, .076) : vec3(.323, .144, .045);
or_ *= mix(vec3(.16, .12, .10), vec3(1.06), clamp(smoothstep(.12, .95, creux) * .8 + (nuage - .5) * .5 + .12, 0., 1.));
diffuseColor.rgb = dorure ? or_ : pierre;`;

const RUGOSITE = `
float roughnessFactor = chair ? mix(.42, .80, short_) : piece == 1 ? .62 : piece == 2 ? .30 : piece == 3 ? .50 : piece == 4 ? .42 : .14;`;

const DORER = `
float metalnessFactor = dorure ? 1. : 0.;`;

const OMBRER = `
#include <aomap_fragment>
vec3 rebond = pow(vec3(max(creux, .02)), vec3(.92, 1.08, 1.2));
reflectedLight.indirectDiffuse *= rebond;
reflectedLight.indirectSpecular *= mix(.18, 1., smoothstep(.1, .9, creux));
reflectedLight.directDiffuse *= mix(vec3(1.), rebond, .45);`;

const ROUGEOYER = `
#include <emissivemap_fragment>
float incandescence = vChaleur * mix(.55, 1., creux) * (.66 + .3 * nuage) * (1. - short_);
vec3 lueur = texture2D(metal, vec2(clamp(incandescence, .002, .998), .5)).rgb;
diffuseColor.rgb *= 1. - .62 * smoothstep(.1, .6, incandescence);
totalEmissiveRadiance += lueur * lueur * .62;`;

export const MARBRE: Patine = {
  statue: 'atalante',
  sculptee: false,
  lumieres: { ciel: 0.16, soleil: 3, reflets: 0.4 },
  peindre: TAILLER,
  rugosite: RUGOSITE,
  metal: DORER,
  relever: REDRESSER_LA_NORMALE,
  rougeoyer: ROUGEOYER,
  ombrer: OMBRER,
};
