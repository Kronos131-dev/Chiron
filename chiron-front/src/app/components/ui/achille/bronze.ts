import { Patine, REDRESSER_LA_NORMALE } from './patine';

const PATINER = `
#include <map_fragment>
float entrecuisse = vMatiere < .5 ? (1. - smoothstep(.07, .12, abs(vAuRepos.x))) * smoothstep(.50, .58, vAuRepos.y) * (1. - smoothstep(.80, .88, vAuRepos.y)) : 0.;
creux = (vMatiere < .5 ? texture2D(normalMap, vNormalMapUv).b : 1.) * vOmbre;
creux = mix(creux, max(creux, .78), entrecuisse);
float nuage = grain(vAuRepos * 9.) * .6 + grain(vAuRepos * 31.) * .4;
float usure = clamp(smoothstep(.35, 1., creux) * .72 + (nuage - .5) * .5, 0., 1.);
vec3 bronze = mix(vec3(.070, .036, .022), vec3(.60, .365, .215), usure);
vec3 etoffe = mix(vec3(.060, .031, .020), vec3(.42, .262, .165), clamp(creux * .85 + (nuage - .5) * .4, 0., 1.));
vec3 dore = mix(vec3(.080, .040, .018), vec3(.62, .385, .190), clamp(creux * 1.05 + (nuage - .5) * .35, 0., 1.));
float culotte = vMatiere < .5 && abs(vAuRepos.x) < .33 ? smoothstep(.759, .7605, vAuRepos.y) * (1. - smoothstep(.930, .932, vAuRepos.y)) : 0.;
culotte *= 1. - smoothstep(.10, .14, abs(vAuRepos.x)) * smoothstep(.84, .87, vAuRepos.y);
float ombreDuKilt = max(smoothstep(.25, .7, vVersLAutreJambe), 1. - smoothstep(.03, .07, abs(vAuRepos.x))) * (1. - smoothstep(.07, .125, abs(vAuRepos.x))) * smoothstep(.61, .69, vAuRepos.y) * (1. - smoothstep(.86, .92, vAuRepos.y)) * jambesSerrees;
if (vMatiere < .5) culotte = gl_FrontFacing ? max(culotte, ombreDuKilt) : 1.;
vec3 lin = mix(vec3(.030, .018, .012), vec3(.052, .030, .020), nuage);
diffuseColor.rgb = vMatiere < .5 ? mix(bronze, lin, culotte) : (vMatiere < 1.5 ? etoffe : dore);`;

const RUGOSITE = `
float roughnessFactor = vMatiere < .5 ? mix(mix(.56, .35, usure), .95, culotte) : (vMatiere < 1.5 ? .58 : .44);`;

const DEMETALLISER = `
float metalnessFactor = metalness * (1. - culotte);`;

const RELEVER = `
vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.);
mapN.xy *= vMatiere > .5 ? 0. : (1. - culotte) * (1. - entrecuisse);
mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
normal = normalize(tbn * mapN);
${REDRESSER_LA_NORMALE}`;

const ROUGEOYER = `
#include <emissivemap_fragment>
float incandescence = vChaleur * mix(.45, 1., creux) * (.62 + .3 * nuage);
vec3 lueur = texture2D(metal, vec2(clamp(incandescence, .002, .998), .5)).rgb;
diffuseColor.rgb *= 1. - .55 * smoothstep(.1, .6, incandescence);
totalEmissiveRadiance += lueur * lueur * .62;`;

export const BRONZE: Patine = {
  statue: 'achille',
  sculptee: true,
  lumieres: { ciel: 0.9, soleil: 1.5, reflets: 1 },
  peindre: PATINER,
  rugosite: RUGOSITE,
  metal: DEMETALLISER,
  relever: RELEVER,
  rougeoyer: ROUGEOYER,
};
