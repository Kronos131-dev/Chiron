import {
  ACESFilmicToneMapping,
  Bone,
  BoxGeometry,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  RGBADepthPacking,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  Skeleton,
  SkinnedMesh,
  Texture,
  TextureLoader,
  Vector3,
  WebGLProgramParametersWithUniforms,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { Chaleurs } from '../../../shared/statue';
import { NIVEAUX_DE_CHALEUR, paletteDuMetal } from '../../../util/incandescence';
import { Agres } from './agres';
import { coefficients, nuanceurDeLaChair, textureDesCorrectifs } from './chair';
import { Contraction } from './contraction';
import { Corps, chargerLeCorps } from './corps';
import { Charge, Geste } from './geste';
import { CorpsPose, Cote, Squelette, interpoler } from './pose';

const RELIEF = '/images/achille/relief-v1.webp';
const DEFINITION_MAX = 2;
const CHAMP = 27;
const EPAISSEUR_DU_CORPS = 0.085;
const DISTANCE_MINIMALE = 2.9;
const RAYON_DU_DISQUE = 0.21;
const DEMI_BARRE = 0.95;
const DEMI_PLATEAU = 0.17;
const DEBORD_DE_LA_CHARGE: Partial<Record<Charge, number>> = {
  halteres: 0.08,
  kettlebells: 0.1,
  haltere: 0.15,
  kettlebell: 0.15,
  ballon: 0.14,
  disque: 0.18,
};
const LONGUEUR_DE_MAIN = 0.2;
const HAUTEUR_DU_REGARD = 0.2;
const PIXELS_DES_COMMANDES = 60;

const GONFLEMENT = 0.0075;
const ECHANTILLONS_DU_GESTE = 24;

const DECLARATIONS_DU_SOMMET = `
#include <common>
attribute vec2 muscles;
attribute vec2 forces;
attribute float matiere;
attribute float ombre;
uniform float chaleurs[16];
uniform float tensions[32];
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

const DECLARATIONS_DU_FRAGMENT = `
#include <common>
uniform sampler2D metal;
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
float culotte = vMatiere < .5 && abs(vAuRepos.x) < .33 ? smoothstep(.759, .7605, vAuRepos.y) * (1. - smoothstep(.955, .957, vAuRepos.y)) : 0.;
float ombreDuKilt = max(smoothstep(.25, .7, vVersLAutreJambe), 1. - smoothstep(.03, .07, abs(vAuRepos.x))) * (1. - smoothstep(.07, .125, abs(vAuRepos.x))) * smoothstep(.61, .69, vAuRepos.y) * (1. - smoothstep(.86, .92, vAuRepos.y));
if (vMatiere < .5) culotte = gl_FrontFacing ? max(culotte, ombreDuKilt) : 1.;
vec3 lin = mix(vec3(.013, .008, .006), vec3(.022, .013, .009), nuage);
diffuseColor.rgb = vMatiere < .5 ? mix(bronze, lin, culotte) : (vMatiere < 1.5 ? etoffe : dore);`;

const RUGOSITE = `
float roughnessFactor = vMatiere < .5 ? mix(mix(.56, .35, usure), .95, culotte) : (vMatiere < 1.5 ? .58 : .44);`;

const DEMETALLISER = `
float metalnessFactor = metalness * (1. - culotte);`;

const RELEVER = `
vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.);
mapN.xy *= vMatiere > .5 ? 0. : (1. - culotte) * (1. - entrecuisse);
mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
normal = normalize(tbn * mapN);`;

const ROUGEOYER = `
#include <emissivemap_fragment>
float incandescence = vChaleur * mix(.45, 1., creuxDuBronze) * (.62 + .3 * nuage);
vec3 lueur = texture2D(metal, vec2(clamp(incandescence, .002, .998), .5)).rgb;
diffuseColor.rgb *= 1. - .55 * smoothstep(.1, .6, incandescence);
totalEmissiveRadiance += lueur * lueur * .62;`;

function textureDuMetal(): DataTexture {
  const texture = new DataTexture(paletteDuMetal(), NIVEAUX_DE_CHALEUR, 1);
  texture.colorSpace = NoColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function reflets(rendu: WebGLRenderer): WebGLRenderTarget {
  const studio = new Scene();
  studio.background = new Color(0x0b0c10);
  const panneau = (couleur: number, force: number, lieu: number[], taille: number[]) => {
    const matiere = new MeshBasicMaterial({ color: new Color(couleur).multiplyScalar(force) });
    const mur = new Mesh(new BoxGeometry(taille[0], taille[1], 0.1), matiere);
    mur.position.set(lieu[0], lieu[1], lieu[2]);
    mur.lookAt(0, 0, 0);
    studio.add(mur);
  };
  panneau(0xfff0e2, 8, [-4, 3.2, 3.5], [2.6, 4]);
  panneau(0xffdcbc, 4.5, [4.6, 1.4, 1.5], [1.1, 5]);
  panneau(0xdfe6f5, 5, [2.6, 2.6, -4.6], [2.2, 4]);
  panneau(0xffcfa4, 3.5, [-4.4, 0.6, -3], [1.2, 4]);
  panneau(0xfff4ea, 2.6, [0, 5.4, 0.5], [3.4, 3.4]);
  const generateur = new PMREMGenerator(rendu);
  const cible = generateur.fromScene(studio, 0.035);
  generateur.dispose();
  studio.traverse((objet) => {
    if (!(objet instanceof Mesh)) return;
    objet.geometry.dispose();
    (objet.material as MeshBasicMaterial).dispose();
  });
  return cible;
}

export class Atelier {
  azimut = 0.6;
  vitesse = 1;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(CHAMP, 1, 0.1, 30);
  private readonly chaleurs = { value: new Array<number>(16).fill(0) };
  private readonly tensions = { value: new Array<number>(32).fill(0) };
  private readonly contraction: Contraction;
  private readonly squelette: Squelette;
  private readonly os: Bone[];
  private readonly mains: Record<Cote, { poing: Mesh; plat: Mesh }>;
  private readonly matiere: MeshStandardMaterial;
  private readonly chair: MeshStandardMaterial;
  private readonly ombreDeLaChair: MeshDepthMaterial;
  private readonly correctifs: DataTexture;
  private readonly coefficients = { value: [] as number[] };
  private readonly metal = textureDuMetal();
  private readonly environnement: WebGLRenderTarget;
  private readonly soleil = new DirectionalLight(0xffe2c4, 1.5);
  private readonly sol: Mesh;
  private agres: Agres | null = null;
  private geste: Geste | null = null;
  private instant = 0;
  private cible = new Vector3(0, 0.9, 0);
  private partLibre = 1;
  private encombrement: Vector3[] = [];
  private azimutDuGeste = 0;

  private constructor(
    private readonly rendu: WebGLRenderer,
    private readonly corps: Corps,
    private readonly relief: Texture,
  ) {
    rendu.outputColorSpace = SRGBColorSpace;
    rendu.toneMapping = ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1.12;
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = PCFShadowMap;
    this.environnement = reflets(rendu);
    this.scene.environment = this.environnement.texture;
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
    this.correctifs = textureDesCorrectifs(corps.chair);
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
    peau.castShadow = true;
    peau.receiveShadow = true;
    peau.bind(new Skeleton(this.os, inverses), new Matrix4());
    this.scene.add(peau);
    this.mains = { G: this.fabriquerLaMain('G'), D: this.fabriquerLaMain('D') };
  }

  static async ouvrir(toile: HTMLCanvasElement): Promise<Atelier> {
    const [corps, relief] = await Promise.all([
      chargerLeCorps(),
      new TextureLoader().loadAsync(RELIEF),
    ]);
    relief.flipY = true;
    relief.colorSpace = NoColorSpace;
    relief.anisotropy = 4;
    const rendu = new WebGLRenderer({
      canvas: toile,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    return new Atelier(rendu, corps, relief);
  }

  jouer(geste: Geste, charge: Charge): void {
    if (this.agres) {
      this.scene.remove(this.agres.groupe);
      this.agres.liberer();
    }
    this.agres = new Agres(geste, charge);
    this.scene.add(this.agres.groupe);
    const poses = this.squelette.harmoniser(geste.cles.map(({ pose }) => pose));
    this.geste = { ...geste, cles: geste.cles.map((cle, i) => ({ ...cle, pose: poses[i] })) };
    this.instant = 0;
    this.contraction.mesurer(this.posesDuGeste(this.geste));
    this.azimutDuGeste = MathUtils.degToRad(geste.azimut ?? 35);
    this.azimut = this.azimutDuGeste;
    this.cadrer(geste, charge);
    this.avancer(0);
  }

  chauffer(chaleurs: Chaleurs): void {
    this.corps.muscles.forEach((muscle, rang) => {
      this.chaleurs.value[rang] = chaleurs[muscle] ?? 0;
    });
  }

  ajuster(largeur: number, hauteur: number): void {
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, DEFINITION_MAX));
    this.rendu.setSize(largeur, hauteur, false);
    this.camera.aspect = largeur / Math.max(1, hauteur);
    this.partLibre = 1 - Math.min(0.3, PIXELS_DES_COMMANDES / Math.max(1, hauteur));
    this.camera.setViewOffset(largeur, hauteur, 0, PIXELS_DES_COMMANDES / 2, largeur, hauteur);
  }

  avancer(secondes: number): void {
    if (!this.geste) return;
    this.instant += secondes * this.vitesse;
    const pose = this.squelette.poser(this.poseA(this.geste, this.instant));
    this.appliquer(pose);
    this.agres?.suivre(pose);
  }

  peindre(): void {
    const distance = Math.max(
      this.distanceUtile(this.azimutDuGeste),
      this.distanceUtile(this.azimut),
    );
    this.camera.position
      .copy(this.regardDepuis(this.azimut))
      .multiplyScalar(distance)
      .add(this.cible);
    this.camera.lookAt(this.cible);
    this.soleil.position
      .set(Math.sin(this.azimut - 0.75) * 3, 4.2, Math.cos(this.azimut - 0.75) * 3)
      .add(this.cible);
    this.soleil.target.position.copy(this.cible);
    this.scene.environmentRotation.y = this.azimut;
    this.rendu.render(this.scene, this.camera);
  }

  fermer(): void {
    this.agres?.liberer();
    this.scene.traverse((objet: Object3D) => {
      if (objet instanceof Mesh) objet.geometry.dispose();
    });
    this.matiere.dispose();
    this.chair.dispose();
    this.ombreDeLaChair.dispose();
    this.correctifs.dispose();
    (this.sol.material as ShadowMaterial).dispose();
    this.relief.dispose();
    this.metal.dispose();
    this.environnement.dispose();
    this.rendu.dispose();
    this.rendu.forceContextLoss();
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
    nuanceur.uniforms['correctifs'] = { value: this.correctifs };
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
      normalMap: this.relief,
      side: DoubleSide,
    });
    matiere.customProgramCacheKey = () => `bronze-${vivante}`;
    matiere.onBeforeCompile = (nuanceur) => {
      if (vivante) this.animerLaChair(nuanceur);
      nuanceur.uniforms['chaleurs'] = this.chaleurs;
      nuanceur.uniforms['tensions'] = this.tensions;
      nuanceur.uniforms['metal'] = { value: this.metal };
      nuanceur.vertexShader = nuanceur.vertexShader
        .replace(
          '#include <common>',
          DECLARATIONS_DU_SOMMET + (vivante ? nuanceurDeLaChair(this.corps.chair) : ''),
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>\nvec3 lieuVivant = position;${vivante ? '\ncorriger(lieuVivant, objectNormal);' : ''}`,
        )
        .replace('#include <begin_vertex>', CHAUFFER_LE_SOMMET);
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

  private posesDuGeste(geste: Geste): CorpsPose[] {
    const total = geste.cles.reduce((somme, { duree, pause = 0 }) => somme + duree + pause, 0);
    return Array.from({ length: ECHANTILLONS_DU_GESTE }, (_, i) =>
      this.squelette.poser(this.poseA(geste, (i * total) / ECHANTILLONS_DU_GESTE)),
    );
  }

  private tendre(pose: CorpsPose): void {
    this.corps.muscles.forEach((muscle, rang) => {
      const effort = this.chaleurs.value[rang] * GONFLEMENT;
      this.tensions.value[rang] = effort * this.contraction.contraction(muscle, 'D', pose);
      this.tensions.value[16 + rang] = effort * this.contraction.contraction(muscle, 'G', pose);
    });
  }

  private poseA({ cles }: Geste, instant: number) {
    if (cles.length === 1) return cles[0].pose;
    const total = cles.reduce((somme, { duree, pause = 0 }) => somme + duree + pause, 0);
    let reste = MathUtils.euclideanModulo(instant, total);
    for (let i = 0; i < cles.length; i++) {
      const suivante = cles[(i + 1) % cles.length];
      const pause = cles[i].pause ?? 0;
      if (reste < pause) return cles[i].pose;
      reste -= pause;
      if (reste < suivante.duree) {
        const part = MathUtils.smootherstep(reste / suivante.duree, 0, 1);
        return interpoler(cles[i].pose, suivante.pose, part);
      }
      reste -= suivante.duree;
    }
    return cles[0].pose;
  }

  private appliquer(pose: CorpsPose): void {
    this.coefficients.value = coefficients(this.corps.chair, pose);
    this.tendre(pose);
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

  private bordsDuPlateau(os: CorpsPose['os']): Vector3[] {
    const pied = os.get('orteilsG')!.position;
    return [-DEMI_PLATEAU, DEMI_PLATEAU].map((ecart) =>
      pied.clone().add(new Vector3(0, ecart, -ecart)),
    );
  }

  private boutsDeLaBarre(mains: CorpsPose['mains']): Vector3[] {
    const milieu = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
    const axe = mains.G.prise.clone().sub(mains.D.prise).setLength(DEMI_BARRE);
    return [axe, axe.clone().negate()].flatMap((bout) =>
      [RAYON_DU_DISQUE, -RAYON_DU_DISQUE].map((ecart) =>
        milieu
          .clone()
          .add(bout)
          .add(new Vector3(0, ecart, 0)),
      ),
    );
  }

  private cadrer(geste: Geste, charge: Charge): void {
    const enBarre = !!geste.porte && charge === 'barre';
    const debord = geste.porte && DEBORD_DE_LA_CHARGE[charge];
    const poses = geste.cles.map(({ pose }) => this.squelette.poser(pose));
    const surPlateau = !!geste.decor?.some(({ type }) => type === 'plateau');
    const points = poses.flatMap(({ articulations, mains, os }) => [
      ...articulations,
      ...(['G', 'D'] as const)
        .filter((cote) => mains[cote].aPlat)
        .map((cote) => mains[cote].poignet.clone().add(new Vector3(0, LONGUEUR_DE_MAIN, 0))),
      ...(enBarre ? this.boutsDeLaBarre(mains) : []),
      ...(surPlateau ? this.bordsDuPlateau(os) : []),
      ...(debord && !mains.G.aPlat
        ? [-debord, debord].map((ecart) => mains.G.prise.clone().add(new Vector3(0, ecart, 0)))
        : []),
    ]);
    const min = points.reduce((m, p) => m.min(p), new Vector3(9, 9, 9));
    const max = points.reduce((m, p) => m.max(p), new Vector3(-9, -9, -9));
    min.y = Math.min(min.y, 0);
    this.cible = min.clone().add(max).multiplyScalar(0.5);
    this.encombrement = [...points, new Vector3(this.cible.x, 0, this.cible.z)].map((point) =>
      point.sub(this.cible),
    );
  }

  private regardDepuis(azimut: number): Vector3 {
    return new Vector3(
      Math.sin(azimut) * Math.cos(HAUTEUR_DU_REGARD),
      Math.sin(HAUTEUR_DU_REGARD),
      Math.cos(azimut) * Math.cos(HAUTEUR_DU_REGARD),
    );
  }

  private distanceUtile(azimut: number): number {
    const tangente = Math.tan(MathUtils.degToRad(CHAMP / 2));
    const regard = this.regardDepuis(azimut);
    const travers = new Vector3(Math.cos(azimut), 0, -Math.sin(azimut));
    const haut = regard.clone().cross(travers);
    return this.encombrement.reduce((distance, point) => {
      const largeur = (Math.abs(point.dot(travers)) + EPAISSEUR_DU_CORPS) / this.camera.aspect;
      const hauteur = (Math.abs(point.dot(haut)) + EPAISSEUR_DU_CORPS) / this.partLibre;
      return Math.max(distance, point.dot(regard) + Math.max(largeur, hauteur) / tangente);
    }, DISTANCE_MINIMALE);
  }
}
