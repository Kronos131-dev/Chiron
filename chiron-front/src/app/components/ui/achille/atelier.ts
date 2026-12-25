import {
  Box3,
  Bone,
  CircleGeometry,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  MathUtils,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  RGBADepthPacking,
  Scene,
  ShadowMaterial,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector2,
  Vector3,
  Vector4,
  WebGLProgramParametersWithUniforms,
  WebGLRenderer,
} from 'three';
import { Chaleurs } from '../../../shared/statue';
import { Agres, MatieresDesAgres, ligneDeLaBarre } from './agres';
import { coefficients, nuanceurDeLaChair } from './chair';
import { Contraction } from './contraction';
import type { Corps } from './corps';
import { Deroule, Etape, Moment, harmoniserLeGeste } from './deroule';
import type { Fonderie } from './fonderie';
import { Charge, Geste, Porte } from './geste';
import { debout } from './mouvements/postures';
import { CorpsPose, Cote, Squelette } from './pose';
import { Marges, Orbite } from './orbite';
import { Sanctuaire } from './sanctuaire';
import { Trace } from './trace';

const DEFINITION_MAX = 2;
const DEFINITION_MIN = 1;
const CADENCE_VISEE = 1 / 60;
const CADENCE_TROP_LENTE = 1 / 32;
const INERTIE_DE_LA_CADENCE = 0.04;
const SANS_MARGE: Marges = { haut: 0, bas: 0 };
const CHAMP = 27;
const DISTANCE_MINIMALE = 2.9;
const PARCOURS_A_SUIVRE = 1.1;
const DISTANCE_DE_PRES = 1.5;
const RAYON_DU_DISQUE = 0.21;
const RAYON_DU_DISQUE_AU_SOL = 0.26;
const DEMI_BARRE = 0.95;
const BARRE_A_L_IMAGE = 0.84;
const DEMI_PLATEAU = 0.17;
const DEBORD_DE_LA_CHARGE: Partial<Record<Charge, number>> = {
  halteres: 0.08,
  kettlebells: 0.1,
  haltere: 0.15,
  kettlebell: 0.15,
  ballon: 0.14,
  disque: 0.18,
};
const PORTES_A_LA_MAIN: Porte[] = ['mains', 'jointes', 'dos', 'clavicules'];
const MONTEE_EN_CHALEUR = 0.25;
const LONGUEUR_DE_MAIN = 0.2;
const POINTS_DU_TRACE = 120;

const GONFLEMENT = 0.0075;
// WHY: sans volume déclaré, three le mesure à la première image en pliant chaque sommet du corps sur le
// processeur. Rien ne s'en sert ici, sinon l'ordre des objets opaques.
const VOLUME_DU_CORPS = new Sphere(new Vector3(0, 1, 0), 1.5);
const LOIN_DU_CORPS = new Vector4(0, 99, 0, 1);
const ECHANTILLONS_DU_GESTE = 32;
const PART_DU_CHEMIN_PARCOURU = 0.8;

const DECLARATIONS_DU_SOMMET = `
#include <common>
attribute vec2 muscles;
attribute vec2 forces;
attribute float matiere;
attribute float ombre;
uniform float chaleurs[16];
uniform float tensions[32];
uniform vec4 barre;
varying float vChaleur;
varying float vMatiere;
varying float vOmbre;
varying vec3 vAuRepos;
varying float vVersLAutreJambe;`;

const CHAUFFER_LE_SOMMET = `
#include <begin_vertex>
vChaleur = max(forces.x * chaleurs[int(muscles.x + .5)], forces.y * chaleurs[int(muscles.y + .5)]);
vMatiere = matiere;
vOmbre = ombre;
vAuRepos = position;
vVersLAutreJambe = normalize(normal).x * (position.x > 0. ? -1. : 1.);
int coteTendu = position.x > 0. ? 16 : 0;
float tension = forces.x * forces.x * tensions[coteTendu + int(muscles.x + .5)] + forces.y * forces.y * tensions[coteTendu + int(muscles.y + .5)];
transformed = lieuVivant + objectNormal * tension * smoothstep(0., .03, abs(position.x));`;

// WHY: une barre posée contre les cuisses écrase le kilt au lieu de s'y noyer. Et hanche pliée, la
// peau du bassin déborde à travers l'étoffe : elle passe devant, seule sa profondeur avance.
const PORTER_L_ETOFFE_DEVANT = `
bool pagne = matiere > .5 && abs(position.x) < .24;
if (pagne) {
  vec2 depuisLaBarre = transformed.yz - barre.xy;
  float enfoncement = dot(depuisLaBarre, barre.zw) + .017;
  float loin = dot(depuisLaBarre, vec2(-barre.w, barre.z));
  transformed.yz -= barre.zw * clamp(enfoncement - 7. * loin * loin, 0., .032);
}
#include <project_vertex>
if (pagne) {
  vec4 avancee = projectionMatrix * vec4(mvPosition.xyz * (1. - 0.022 / length(mvPosition.xyz)), 1.);
  gl_Position.z = avancee.z / avancee.w * gl_Position.w;
}`;

const DECLARATIONS_DU_FRAGMENT = `
#include <common>
uniform sampler2D metal;
uniform float jambesSerrees;
varying float vChaleur;
varying float vMatiere;
varying float vOmbre;
varying vec3 vAuRepos;
varying float vVersLAutreJambe;
float creuxDuBronze = 1.;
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

const PATINER = `
#include <map_fragment>
float entrecuisse = vMatiere < .5 ? (1. - smoothstep(.07, .12, abs(vAuRepos.x))) * smoothstep(.50, .58, vAuRepos.y) * (1. - smoothstep(.80, .88, vAuRepos.y)) : 0.;
creuxDuBronze = (vMatiere < .5 ? texture2D(normalMap, vNormalMapUv).b : 1.) * vOmbre;
creuxDuBronze = mix(creuxDuBronze, max(creuxDuBronze, .78), entrecuisse);
float nuage = grain(vAuRepos * 9.) * .6 + grain(vAuRepos * 31.) * .4;
float usure = clamp(smoothstep(.35, 1., creuxDuBronze) * .72 + (nuage - .5) * .5, 0., 1.);
vec3 bronze = mix(vec3(.070, .036, .022), vec3(.60, .365, .215), usure);
vec3 etoffe = mix(vec3(.060, .031, .020), vec3(.42, .262, .165), clamp(creuxDuBronze * .85 + (nuage - .5) * .4, 0., 1.));
vec3 dore = mix(vec3(.080, .040, .018), vec3(.62, .385, .190), clamp(creuxDuBronze * 1.05 + (nuage - .5) * .35, 0., 1.));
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
vec3 facette = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
normal = normalize(mix(facette, normal, smoothstep(-.3, .02, dot(normal, normalize(vViewPosition)))));`;

const ROUGEOYER = `
#include <emissivemap_fragment>
float incandescence = vChaleur * mix(.45, 1., creuxDuBronze) * (.62 + .3 * nuage);
vec3 lueur = texture2D(metal, vec2(clamp(incandescence, .002, .998), .5)).rgb;
diffuseColor.rgb *= 1. - .55 * smoothstep(.1, .6, incandescence);
totalEmissiveRadiance += lueur * lueur * .62;`;

interface GesteJoue {
  geste: Geste;
  charge: Charge;
  partDuSol: boolean;
}

const ouvertureDesCuisses = ({ os }: CorpsPose): number => {
  const [gauche, droite] = ['cuisseBasG', 'cuisseBasD'].map((nom) =>
    new Vector3(0, -1, 0).applyQuaternion(os.get(nom)!.rotation),
  );
  return gauche.angleTo(droite);
};

export class Atelier {
  vitesse = 1;
  readonly orbite: Orbite;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(CHAMP, 1, 0.1, 30);
  private readonly chaleurs = { value: new Array<number>(16).fill(0) };
  private readonly tensions = { value: new Array<number>(32).fill(0) };
  private readonly barre = { value: LOIN_DU_CORPS.clone() };
  private readonly jambesSerrees = { value: 1 };
  private readonly contraction: Contraction;
  private readonly squelette: Squelette;
  private readonly os: Bone[];
  private readonly mains: Record<Cote, { poing: Mesh; plat: Mesh }>;
  private readonly matiere: MeshStandardMaterial;
  private readonly chair: MeshStandardMaterial;
  private readonly ombreDeLaChair: MeshDepthMaterial;
  private readonly coefficients = { value: [] as number[] };
  private readonly corps: Corps;
  private readonly rendu: WebGLRenderer;
  private readonly soleil = new DirectionalLight(0xffe2c4, 1.5);
  private readonly sol: Mesh;
  private readonly matieresDesAgres = new MatieresDesAgres();
  private agres: Agres | null = null;
  private deroule: Deroule | null = null;
  private joue: GesteJoue | null = null;
  private disques: number[] | null = null;
  private instant = 0;
  private enFilature = false;
  private momentFort = 0;
  private definition = DEFINITION_MAX;
  private taille = { largeur: 1, hauteur: 1, marges: SANS_MARGE };
  private cadence = CADENCE_VISEE;
  private chaleursDuGeste: Chaleurs = {};
  private trajectoireVisible = false;
  private enBarre = false;
  private sanctuaire: Sanctuaire | null = null;
  private trace: Trace | null = null;

  constructor(private readonly fonderie: Fonderie) {
    const { corps, rendu, environnement } = fonderie;
    this.corps = corps;
    this.rendu = rendu;
    this.orbite = new Orbite(this.camera);
    this.scene.environment = environnement.texture;
    this.scene.add(new HemisphereLight(0xffe9d2, 0x3a2a20, 0.9));
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(1024, 1024);
    this.soleil.shadow.radius = 5;
    this.soleil.shadow.bias = -0.0006;
    this.soleil.shadow.normalBias = 0.02;
    this.scene.add(this.soleil, this.soleil.target);
    this.sol = new Mesh(new CircleGeometry(4, 48), new ShadowMaterial({ opacity: 0.55 }));
    this.sol.rotation.x = -Math.PI / 2;
    this.sol.receiveShadow = true;
    this.scene.add(this.sol);

    this.squelette = new Squelette(corps);
    this.contraction = new Contraction(this.squelette, corps.muscles);
    this.coefficients.value = new Array<number>(corps.chair.composantes * 4).fill(0);
    this.matiere = this.fondreLeBronze(false);
    this.chair = this.fondreLeBronze(true);
    this.ombreDeLaChair = this.projeterLaChair();
    this.os = corps.os.map((nom) => {
      const os = new Bone();
      os.name = nom;
      os.matrixAutoUpdate = false;
      os.matrixWorldAutoUpdate = false;
      return os;
    });
    const inverses = corps.os.map((nom) =>
      new Matrix4().makeTranslation(this.squelette.pivot(nom).negate()),
    );
    const peau = new SkinnedMesh(corps.peau, this.chair);
    peau.customDepthMaterial = this.ombreDeLaChair;
    peau.frustumCulled = false;
    peau.boundingSphere = VOLUME_DU_CORPS;
    peau.castShadow = true;
    peau.receiveShadow = true;
    peau.bind(new Skeleton(this.os, inverses), new Matrix4());
    this.scene.add(peau);
    this.mains = { G: this.fabriquerLaMain('G'), D: this.fabriquerLaMain('D') };
  }

  jouer(geste: Geste, charge: Charge): void {
    const { poses } = this.monter(geste, charge);
    this.cadrer(geste, charge, poses);
    this.effacerLaTrace();
    if (this.trajectoireVisible) this.tracer();
    this.avancer(0);
  }

  // WHY: un nuanceur se compile de son côté, mais le premier dessin qui s'en sert attend la fin sur le
  // fil principal. On demande donc la compilation d'abord, et on ne dessine qu'une fois tout prêt.
  async compiler(): Promise<void> {
    await this.rendu.compileAsync(this.scene, this.camera);
  }

  composerLaPhoto(geste: Geste, charge: Charge, chaleurs: Chaleurs, cote: number): void {
    this.monter(geste, charge);
    this.effacerLaTrace();
    this.instant = this.momentFort;
    this.chauffer(chaleurs);
    this.orbite.ajuster(cote, cote, SANS_MARGE);
    this.cadrer(geste, charge, [this.poseCourante()]);
    this.avancer(0);
  }

  // WHY: la photo se développe dans un coin de la toile. La redimensionner puis la rendre à l'écran en
  // cours coûterait deux réallocations par vignette.
  photographier(cote: number): void {
    const plein = this.rendu.getSize(new Vector2());
    const coin = cote / this.rendu.getPixelRatio();
    this.rendu.setViewport(0, 0, coin, coin);
    this.rendu.setScissor(0, 0, coin, coin);
    this.rendu.setScissorTest(true);
    this.peindre();
    this.rendu.setScissorTest(false);
    this.rendu.setViewport(0, 0, plein.x, plein.y);
  }

  lester(disques: number[] | null): void {
    this.disques = disques;
    if (!this.joue || !this.agres) return;
    this.equiper(this.joue);
    this.avancer(0);
  }

  allerAuMomentFort(): void {
    this.instant = this.momentFort;
    this.avancer(0);
  }

  finApres(repetitions: number): number {
    if (repetitions === Infinity) return Infinity;
    return repetitions * (this.deroule?.duree ?? 0) + this.momentFort;
  }

  get ecoule(): number {
    return this.instant;
  }

  chauffer(chaleurs: Chaleurs): void {
    this.chaleursDuGeste = chaleurs;
    this.attiser(1);
  }

  get etapes(): Etape[] {
    return this.deroule?.etapes ?? [];
  }

  get moment(): Moment | null {
    return this.deroule?.momentA(this.instant) ?? null;
  }

  get aUneTrajectoire(): boolean {
    const { geste } = this.joue ?? {};
    if (!geste?.porte || !PORTES_A_LA_MAIN.includes(geste.porte) || this.etapes.length < 2)
      return false;
    return !geste.cles.some(({ coupe }) => coupe);
  }

  montrerLaTrajectoire(visible: boolean): void {
    this.trajectoireVisible = visible;
    if (visible && !this.trace) {
      this.tracer();
      this.avancer(0);
    }
    if (this.trace) this.trace.groupe.visible = visible;
  }

  reprendreA(etape: number): void {
    if (this.deroule) this.instant = this.deroule.debutDe(etape);
    this.avancer(0);
  }

  eleverLeSanctuaire(): void {
    this.sanctuaire ??= new Sanctuaire(this.scene);
    this.sol.visible = false;
  }

  ajuster(largeur: number, hauteur: number, marges: Marges = SANS_MARGE): void {
    this.taille = { largeur, hauteur, marges };
    this.dimensionnerLaToile(largeur, hauteur, Math.min(devicePixelRatio, this.definition));
    this.orbite.ajuster(largeur, hauteur, marges);
  }

  // WHY: écrire la taille d'une toile, même identique, vide sa mémoire et la réserve à nouveau.
  private dimensionnerLaToile(largeur: number, hauteur: number, definition: number): void {
    const taille = this.rendu.getSize(new Vector2());
    const inchangee = taille.x === largeur && taille.y === hauteur;
    if (inchangee && this.rendu.getPixelRatio() === definition) return;
    this.rendu.setDrawingBufferSize(largeur, hauteur, definition);
  }

  avancer(secondes: number): void {
    if (!this.deroule) return;
    this.instant += secondes * this.vitesse;
    this.attiser(secondes * this.vitesse);
    const pose = this.poseCourante();
    this.appliquer(pose);
    this.agres?.suivre(pose);
    this.trace?.suivre(this.pointsPortes(pose));
    this.orbite.accompagner(this.enFilature ? this.bassinAuSol(pose) : new Vector3());
  }

  // WHY: un téléphone modeste préfère une image un peu moins fine à une image saccadée. La définition
  // baisse d'un cran quand la cadence s'effondre, et ne remonte pas : l'aller-retour se verrait.
  tenirLaCadence(secondes: number): void {
    this.cadence += (secondes - this.cadence) * INERTIE_DE_LA_CADENCE;
    if (this.cadence < CADENCE_TROP_LENTE || this.definition <= DEFINITION_MIN) return;
    this.definition = Math.max(DEFINITION_MIN, this.definition - 0.5);
    this.cadence = CADENCE_VISEE;
    this.ajuster(this.taille.largeur, this.taille.hauteur, this.taille.marges);
  }

  // WHY: une répétition se lit à partir de son premier effort. Le temps mort qui ouvre la boucle
  // appartient à la fin de la précédente.
  get avancement(): number {
    const { duree, origine } = this.deroule ?? { duree: 1, origine: 0 };
    return (((this.instant - origine) % duree) + duree) % duree;
  }

  allerA(avancement: number): void {
    this.instant = avancement + (this.deroule?.origine ?? 0);
    this.avancer(0);
  }

  get duree(): number {
    return this.deroule?.duree ?? 0;
  }

  animerLeDecor(secondes: number): void {
    this.sanctuaire?.vivre(secondes);
  }

  peindre(): void {
    this.orbite.placer();
    const { azimut, centre } = this.orbite;
    this.soleil.position
      .set(Math.sin(azimut - 0.75) * 3, 4.2, Math.cos(azimut - 0.75) * 3)
      .add(centre);
    this.soleil.target.position.copy(centre);
    this.scene.environmentRotation.y = azimut;
    this.agres?.effacerDevant(this.camera.position);
    this.sanctuaire?.suivreLOeil(this.camera.position);
    this.rendu.domElement.style.opacity = `${1 - (this.moment?.voile ?? 0)}`;
    this.rendu.render(this.scene, this.camera);
  }

  fermer(): void {
    this.agres?.liberer();
    this.matieresDesAgres.liberer();
    this.trace?.liberer();
    this.sanctuaire?.liberer();
    this.sol.geometry.dispose();
    this.matiere.dispose();
    this.chair.dispose();
    this.ombreDeLaChair.dispose();
    (this.sol.material as ShadowMaterial).dispose();
  }

  private monter(geste: Geste, charge: Charge): { deroule: Deroule; poses: CorpsPose[] } {
    this.enBarre = !!geste.porte && (charge === 'barre' || charge === 'guidee');
    const deroule = new Deroule(harmoniserLeGeste(geste, this.squelette));
    this.deroule = deroule;
    this.instant = 0;
    const poses = this.posesDuGeste(deroule);
    const auPlusBas = Math.min(...poses.map(({ mains }) => mains.G.prise.y));
    this.joue = { geste, charge, partDuSol: auPlusBas < RAYON_DU_DISQUE_AU_SOL };
    this.equiper(this.joue);
    this.momentFort = (this.rangLePlusParlant(poses) * deroule.duree) / ECHANTILLONS_DU_GESTE;
    this.contraction.mesurer(poses);
    this.orbite.viser(MathUtils.degToRad(geste.azimut ?? 35));
    return { deroule, poses };
  }

  private equiper({ geste, charge, partDuSol }: GesteJoue): void {
    if (this.agres) {
      this.scene.remove(this.agres.groupe);
      this.agres.liberer();
    }
    this.agres = new Agres(geste, charge, this.matieresDesAgres, this.disques, partDuSol);
    this.scene.add(this.agres.groupe);
  }

  private poseCourante(): CorpsPose {
    return this.squelette.poser(this.deroule!.poseA(this.instant));
  }

  // WHY: une image fixe doit dire le geste à elle seule. Debout les bras le long du corps, un squat et
  // un curl se ressemblent : on retient l'instant le plus éloigné du repos et du point de départ.
  private rangLePlusParlant(poses: CorpsPose[]): number {
    const lieux = (pose: CorpsPose) => {
      const bassin = pose.os.get('bassin')!.position;
      return pose.articulations.map((point) => point.clone().sub(bassin));
    };
    const auRepos = lieux(this.squelette.poser(debout()));
    const [depart, ...suite] = poses.map(lieux);
    const ecart = (a: Vector3[], b: Vector3[]) =>
      a.reduce((somme, point, rang) => somme + point.distanceTo(b[rang]), 0);
    const parlant = [depart, ...suite].map(
      (pose) => ecart(pose, auRepos) + PART_DU_CHEMIN_PARCOURU * ecart(pose, depart),
    );
    return parlant.indexOf(Math.max(...parlant));
  }

  private fabriquerLaMain(cote: Cote): { poing: Mesh; plat: Mesh } {
    const fabriquer = (geometrie: Mesh['geometry']) => {
      const main = new Mesh(geometrie, this.matiere);
      main.castShadow = true;
      if (cote === 'D') main.scale.x = -1;
      this.scene.add(main);
      return main;
    };
    return { poing: fabriquer(this.corps.poing), plat: fabriquer(this.corps.plat) };
  }

  private animerLaChair(nuanceur: WebGLProgramParametersWithUniforms): void {
    const { chair } = this.corps;
    nuanceur.uniforms['correctifs'] = { value: this.fonderie.correctifs };
    nuanceur.uniforms['coefficients'] = this.coefficients;
    nuanceur.uniforms['amplitudes'] = { value: chair.amplitudes };
    nuanceur.uniforms['pentes'] = { value: chair.pentes };
  }

  private projeterLaChair(): MeshDepthMaterial {
    const matiere = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    matiere.onBeforeCompile = (nuanceur) => {
      this.animerLaChair(nuanceur);
      nuanceur.vertexShader = nuanceur.vertexShader
        .replace('#include <common>', `#include <common>${nuanceurDeLaChair(this.corps.chair)}`)
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec3 sansNormale = vec3(0., 1., 0.);\ncorriger(transformed, sansNormale);',
        );
    };
    return matiere;
  }

  private fondreLeBronze(vivante: boolean): MeshStandardMaterial {
    const matiere = new MeshStandardMaterial({
      metalness: 0.94,
      normalMap: this.fonderie.relief,
      side: DoubleSide,
    });
    matiere.customProgramCacheKey = () => `bronze-${vivante}`;
    matiere.onBeforeCompile = (nuanceur) => {
      if (vivante) this.animerLaChair(nuanceur);
      nuanceur.uniforms['chaleurs'] = this.chaleurs;
      nuanceur.uniforms['tensions'] = this.tensions;
      nuanceur.uniforms['barre'] = this.barre;
      nuanceur.uniforms['jambesSerrees'] = this.jambesSerrees;
      nuanceur.uniforms['metal'] = { value: this.fonderie.metal };
      nuanceur.vertexShader = nuanceur.vertexShader
        .replace(
          '#include <common>',
          DECLARATIONS_DU_SOMMET + (vivante ? nuanceurDeLaChair(this.corps.chair) : ''),
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>\nvec3 lieuVivant = position;${vivante ? '\ncorriger(lieuVivant, objectNormal);' : ''}`,
        )
        .replace('#include <begin_vertex>', CHAUFFER_LE_SOMMET)
        .replace('#include <project_vertex>', PORTER_L_ETOFFE_DEVANT);
      nuanceur.fragmentShader = nuanceur.fragmentShader
        .replace('#include <common>', DECLARATIONS_DU_FRAGMENT)
        .replace('#include <map_fragment>', PATINER)
        .replace('#include <roughnessmap_fragment>', RUGOSITE)
        .replace('#include <metalnessmap_fragment>', DEMETALLISER)
        .replace('#include <normal_fragment_maps>', RELEVER)
        .replace('#include <emissivemap_fragment>', ROUGEOYER);
    };
    return matiere;
  }

  private posesDuGeste(deroule: Deroule): CorpsPose[] {
    return Array.from({ length: ECHANTILLONS_DU_GESTE }, (_, i) =>
      this.squelette.poser(deroule.poseA((i * deroule.duree) / ECHANTILLONS_DU_GESTE)),
    );
  }

  private tendre(pose: CorpsPose): void {
    this.corps.muscles.forEach((muscle, rang) => {
      const effort = this.chaleurs.value[rang] * GONFLEMENT;
      this.tensions.value[rang] = effort * this.contraction.contraction(muscle, 'D', pose);
      this.tensions.value[16 + rang] = effort * this.contraction.contraction(muscle, 'G', pose);
    });
  }

  private ecraserLeKilt({ mains, os }: CorpsPose): void {
    if (!this.enBarre || mains.G.tient !== mains.D.tient) {
      this.barre.value.copy(LOIN_DU_CORPS);
      return;
    }
    const barre = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
    const versLaBarre = barre.clone().sub(os.get('bassin')!.position);
    const eloignement = Math.max(0.01, Math.hypot(versLaBarre.y, versLaBarre.z));
    this.barre.value.set(
      barre.y,
      barre.z,
      versLaBarre.y / eloignement,
      versLaBarre.z / eloignement,
    );
  }

  private appliquer(pose: CorpsPose): void {
    this.coefficients.value = coefficients(this.corps.chair, pose);
    this.tendre(pose);
    this.ecraserLeKilt(pose);
    this.jambesSerrees.value = 1 - MathUtils.smoothstep(ouvertureDesCuisses(pose), 0.45, 0.95);
    const unite = new Vector3(1, 1, 1);
    for (const os of this.os) {
      const place = pose.os.get(os.name);
      if (place) os.matrixWorld.compose(place.position, place.rotation, unite);
    }
    for (const cote of ['G', 'D'] as const) {
      const { poignet, orientation, aPlat } = pose.mains[cote];
      const { poing, plat } = this.mains[cote];
      poing.visible = !aPlat;
      plat.visible = aPlat;
      for (const main of [poing, plat]) {
        main.position.copy(poignet);
        main.quaternion.copy(orientation);
      }
    }
  }

  private attiser(secondes: number): void {
    const renfort = this.moment?.enPause ? {} : (this.moment?.renfort ?? {});
    const part = Math.min(1, secondes / MONTEE_EN_CHALEUR);
    this.corps.muscles.forEach((muscle, rang) => {
      const visee = Math.max(this.chaleursDuGeste[muscle] ?? 0, renfort[muscle] ?? 0);
      this.chaleurs.value[rang] += (visee - this.chaleurs.value[rang]) * part;
    });
  }

  private pointsPortes(corps: CorpsPose): Vector3[] {
    if (!this.enBarre) return [corps.mains.G.prise, corps.mains.D.prise];
    const { milieu, axe } = ligneDeLaBarre(corps);
    axe.setLength(DEMI_BARRE + 0.01);
    return [milieu.clone().add(axe), milieu.clone().sub(axe)];
  }

  private effacerLaTrace(): void {
    if (!this.trace) return;
    this.scene.remove(this.trace.groupe);
    this.trace.liberer();
    this.trace = null;
  }

  private tracer(): void {
    const { deroule } = this;
    if (!deroule || !this.aUneTrajectoire) return;
    const passages = Array.from({ length: POINTS_DU_TRACE }, (_, rang) =>
      this.pointsPortes(
        this.squelette.poser(deroule.poseA((rang * deroule.duree) / POINTS_DU_TRACE)),
      ).map((point) => point.clone()),
    );
    this.trace = new Trace(passages, !this.enBarre);
    this.scene.add(this.trace.groupe);
  }

  private bordsDuPlateau(os: CorpsPose['os']): Vector3[] {
    const pied = os.get('orteilsG')!.position;
    return [-DEMI_PLATEAU, DEMI_PLATEAU].map((ecart) =>
      pied.clone().add(new Vector3(0, ecart, -ecart)),
    );
  }

  private boutsDeLaBarre(corps: CorpsPose): Vector3[] {
    const { milieu, axe } = ligneDeLaBarre(corps);
    axe.setLength(BARRE_A_L_IMAGE);
    return [axe, axe.clone().negate()].flatMap((bout) =>
      [RAYON_DU_DISQUE, -RAYON_DU_DISQUE].map((ecart) =>
        milieu
          .clone()
          .add(bout)
          .add(new Vector3(0, ecart, 0)),
      ),
    );
  }

  // WHY: une cheville ou une nuque bouge de quelques centimètres. Vue du corps entier, on ne la voit pas
  // travailler : la caméra se rapproche alors des seuls os nommés par le geste.
  private cadrerDePres(cadre: string[], poses: CorpsPose[]): void {
    this.enFilature = false;
    const points = poses.flatMap(({ os }) => cadre.map((nom) => os.get(nom)!.position.clone()));
    const cible = new Box3().setFromPoints(points).getCenter(new Vector3());
    this.orbite.encadrer(cible, points, DISTANCE_DE_PRES);
  }

  // WHY: un départ de sprint parcourt deux mètres et demi. Cadré en entier, le corps devient minuscule :
  // la caméra avance donc avec le bassin, comme au bord d'une piste.
  private filer(poses: CorpsPose[]): (corps: CorpsPose) => Vector3 {
    const lieux = new Box3().setFromPoints(poses.map((corps) => this.bassinAuSol(corps)));
    const { x, z } = lieux.getSize(new Vector3());
    this.enFilature = Math.hypot(x, z) > PARCOURS_A_SUIVRE;
    const immobile = new Vector3();
    return (corps) => (this.enFilature ? this.bassinAuSol(corps) : immobile);
  }

  private bassinAuSol({ os }: CorpsPose): Vector3 {
    return os.get('bassin')!.position.clone().setY(0);
  }

  private cadrer(geste: Geste, charge: Charge, poses: CorpsPose[]): void {
    if (geste.cadre) return this.cadrerDePres(geste.cadre, poses);
    const debord = geste.porte && DEBORD_DE_LA_CHARGE[charge];
    const surPlateau = !!geste.decor?.some(({ type }) => type === 'plateau');
    const chemin = this.filer(poses);
    const points = poses.flatMap((corps) => {
      const depart = chemin(corps);
      const { articulations, mains, os } = corps;
      return [
        ...articulations,
        ...(this.agres?.encombrement(geste.decor ?? [], corps) ?? []),
        ...(['G', 'D'] as const)
          .filter((cote) => mains[cote].aPlat)
          .map((cote) => mains[cote].poignet.clone().add(new Vector3(0, LONGUEUR_DE_MAIN, 0))),
        ...(this.enBarre ? this.boutsDeLaBarre(corps) : []),
        ...(surPlateau ? this.bordsDuPlateau(os) : []),
        ...(debord && !mains.G.aPlat
          ? [-debord, debord].map((ecart) => mains.G.prise.clone().add(new Vector3(0, ecart, 0)))
          : []),
      ].map((point) => point.clone().sub(depart));
    });
    const min = points.reduce((m, p) => m.min(p), new Vector3(9, 9, 9));
    const max = points.reduce((m, p) => m.max(p), new Vector3(-9, -9, -9));
    min.y = Math.min(min.y, 0);
    const cible = min.clone().add(max).multiplyScalar(0.5);
    this.orbite.encadrer(cible, [...points, new Vector3(cible.x, 0, cible.z)], DISTANCE_MINIMALE);
  }
}
