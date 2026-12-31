import {
  Box3,
  Bone,
  CircleGeometry,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Line3,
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
  WebGLProgramParametersWithUniforms,
  WebGLRenderer,
} from 'three';
import { Chaleurs, Statue } from '../../../shared/statue';
import { Agres, MatieresDesAgres, ligneDeLaBarre } from './agres';
import { BRONZE } from './bronze';
import {
  type Ceinture,
  mesurerLaCeinture,
  nuanceurDeLaCeinture,
  tenueDeLaCeinture,
} from './ceinture';
import { calculerLesCoefficients, nuanceurDeLaChair } from './chair';
import { Contraction } from './contraction';
import type { Corps, Etoffe } from './corps';
import { reglerLesCoussins } from './coussin';
import { Deroule, Moment, harmoniserLeGeste } from './deroule';
import type { Fonderie } from './fonderie';
import { Charge, Geste } from './geste';
import { debout } from './mouvements/postures';
import { doserLaMain } from './mains';
import { Barriere, Parure } from './parure';
import { planDe } from './sellerie';
import type { Obstacle } from './volumes';
import { DECLARATIONS_DU_FRAGMENT, Patine } from './patine';
import { CorpsPose, Cote, Squelette } from './pose';
import { MARBRE } from './marbre';
import { Marges, Orbite } from './orbite';
import { sentirLePoids } from './poids';
import { MANIERE_D_ACHILLE, MANIERE_D_ATALANTE, Maniere, Vie } from './vie';

const DEFINITION_MAX = 1.5;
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
const MONTEE_EN_CHALEUR = 0.25;
const LONGUEUR_DE_MAIN = 0.2;
const TAILLE_REELLE = new Vector3(1, 1, 1);
const CAGE_QUI_RESPIRE = new Set(['cotes', 'thorax']);
const IMMOBILE = new Vector3();

const GONFLEMENT = 0.0075;
// WHY: sans volume déclaré, three le mesure à la première image en pliant chaque sommet du corps sur le
// processeur. Rien ne s'en sert ici, sinon l'ordre des objets opaques.
const VOLUME_DU_CORPS = new Sphere(new Vector3(0, 1, 0), 1.5);
const EPAISSEUR_DE_LA_BARRE = 0.022;
const HALTERE_CONTRE_LA_JUPE = { demiLongueur: 0.085, rayon: 0.06 };
const CREUX_DE_LA_BARRE_COUDEE = 0.034;
const LOIN_DES_CUISSES = 0.3;
const ECHANTILLONS_DU_GESTE = 32;
const PART_DU_CHEMIN_PARCOURU = 0.8;

const DECLARATIONS_DU_SOMMET = `
#include <common>
attribute vec2 muscles;
attribute vec2 forces;
attribute float matiere;
attribute float ombre;
#ifdef TEINTEE
attribute float teinte;
#endif
uniform float chaleurs[16];
uniform float tensions[32];
varying float vChaleur;
varying float vMatiere;
varying float vOmbre;
varying float vTeinte;
varying vec3 vAuRepos;
varying float vVersLAutreJambe;`;

const CHAUFFER_LE_SOMMET = `
#include <begin_vertex>
vChaleur = max(forces.x * chaleurs[int(muscles.x + .5)], forces.y * chaleurs[int(muscles.y + .5)]);
vMatiere = matiere;
vOmbre = ombre;
#ifdef TEINTEE
vTeinte = teinte;
#else
vTeinte = 0.;
#endif
vAuRepos = position;
vVersLAutreJambe = normalize(normal).x * (position.x > 0. ? -1. : 1.);
int coteTendu = position.x > 0. ? 16 : 0;
float tension = forces.x * forces.x * tensions[coteTendu + int(muscles.x + .5)] + forces.y * forces.y * tensions[coteTendu + int(muscles.y + .5)];
transformed = lieuVivant + objectNormal * tension * smoothstep(0., .03, abs(position.x));`;

// WHY: hanche pliée, la peau du bassin déborde à travers l'étoffe. L'étoffe passe devant, surtout
// à la taille où la cuisse la soulève : seule sa profondeur avance.
const PORTER_L_ETOFFE_DEVANT = `
bool pagne = matiere > .5 && matiere < 2.5 && abs(position.x) < .25 && position.y < 1.02;
float avance = pagne ? mix(0.022, 0.05, smoothstep(.82, .89, position.y)) : 0.;
#include <project_vertex>
if (pagne) {
  vec4 avancee = projectionMatrix * vec4(mvPosition.xyz * (1. - avance / length(mvPosition.xyz)), 1.);
  gl_Position.z = avancee.z / avancee.w * gl_Position.w;
}`;

const PASSER_SOUS_LA_CEINTURE = `
if (matiere > .5 && matiere < 1.5 && position.y < 1.02) passerSousLaCeinture(transformed, position.y);`;

const RENTRER_LA_CUISSE = `
if (region > 1.5 && (matiere > 5.5 || matiere < .5) && position.y < .92) passerSousLaCeinture(transformed, position.y);`;

const PATINES: Record<Statue, Patine> = { achille: BRONZE, atalante: MARBRE };
const MANIERES: Record<Statue, Maniere> = {
  achille: MANIERE_D_ACHILLE,
  atalante: MANIERE_D_ATALANTE,
};
const ELAN_DES_ETOFFES = { duree: 1.5, images: 45 };

interface GesteJoue {
  geste: Geste;
  charge: Charge;
  auPlusBas: number;
}

const ouvertureDesCuisses = ({ os }: CorpsPose): number => {
  const [gauche, droite] = ['cuisseBasG', 'cuisseBasD'].map((nom) =>
    new Vector3(0, -1, 0).applyQuaternion(os.get(nom)!.rotation),
  );
  return gauche.angleTo(droite);
};

export class Atelier {
  readonly orbite: Orbite;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(CHAMP, 1, 0.1, 30);
  private readonly chaleurs = { value: new Array<number>(16).fill(0) };
  private readonly tensions = { value: new Array<number>(32).fill(0) };
  private readonly jambesSerrees = { value: 1 };
  private readonly auBassin = { value: new Matrix4() };
  private readonly tenue = { value: 1 };
  private readonly ceinture: Ceinture | null;
  private readonly contraction: Contraction;
  private readonly squelette: Squelette;
  private readonly os: Bone[];
  private readonly mains: Record<Cote, Mesh>;
  private readonly parures: Parure[];
  private readonly patine: Patine;
  private readonly matiere: MeshStandardMaterial;
  private readonly matiereDesEtoffes: MeshStandardMaterial;
  private readonly chair: MeshStandardMaterial;
  private readonly ombreDeLaChair: MeshDepthMaterial;
  private readonly coefficients = { value: [] as number[] };
  private readonly corps: Corps;
  private readonly rendu: WebGLRenderer;
  private readonly soleil = new DirectionalLight(0xffe2c4);
  private readonly sol: Mesh;
  private readonly matieresDesAgres = new MatieresDesAgres();
  private readonly poitrine = TAILLE_REELLE.clone();
  private agres: Agres | null = null;
  private deroule: Deroule | null = null;
  private vie: Vie | null = null;
  private joue: GesteJoue | null = null;
  private disques: number[] | null = null;
  private instant = 0;
  private enFilature = false;
  private momentFort = 0;
  private definition = DEFINITION_MAX;
  private taille = { largeur: 1, hauteur: 1, marges: SANS_MARGE };
  private cadence = CADENCE_VISEE;
  private chaleursDuGeste: Chaleurs = {};
  private enBarre = false;
  private reculDeLaBarre = EPAISSEUR_DE_LA_BARRE;
  private enHalteres = false;
  private enBalancier = false;

  constructor(private readonly fonderie: Fonderie) {
    const { corps, rendu, environnement } = fonderie;
    this.corps = corps;
    this.ceinture = mesurerLaCeinture(corps.peau);
    this.patine = PATINES[fonderie.statue];
    const { ciel, soleil, reflets } = this.patine.lumieres;
    this.rendu = rendu;
    this.orbite = new Orbite(this.camera);
    this.scene.environment = environnement.texture;
    this.scene.environmentIntensity = reflets;
    this.scene.add(new HemisphereLight(0xffe9d2, 0x3a2a20, ciel));
    this.soleil.intensity = soleil;
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(512, 512);
    this.soleil.shadow.radius = 3;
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
    this.matiere = this.fondre(false);
    this.matiereDesEtoffes = this.fondre(false);
    this.chair = this.fondre(true);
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
    this.parures = corps.parures.map((etoffe) => this.vetir(etoffe));
  }

  jouer(geste: Geste, charge: Charge): void {
    const { poses } = this.monter(geste, charge);
    this.cadrer(geste, charge, poses);
    this.avancer(0);
  }

  // WHY: un nuanceur se compile de son côté, mais le premier dessin qui s'en sert attend la fin sur le
  // fil principal. On demande donc la compilation d'abord, et on ne dessine qu'une fois tout prêt.
  async compiler(): Promise<void> {
    await this.rendu.compileAsync(this.scene, this.camera);
  }

  composerLaPhoto(geste: Geste, charge: Charge, chaleurs: Chaleurs, cote: number): void {
    this.monter(geste, charge);
    this.allerA(this.momentFort);
    this.chauffer(chaleurs);
    this.orbite.ajuster(cote, cote, SANS_MARGE);
    this.cadrer(geste, charge, [this.poseCourante()]);
    this.avancer(0);
  }

  lester(disques: number[] | null): void {
    this.disques = disques;
    if (!this.joue || !this.agres) return;
    this.equiper(this.joue);
    this.avancer(0);
  }

  allerAuMomentFort(): void {
    this.allerA(this.momentFort);
    this.avancer(0);
  }

  chauffer(chaleurs: Chaleurs): void {
    this.chaleursDuGeste = chaleurs;
    this.attiser(1);
  }

  get moment(): Moment | null {
    return this.deroule?.momentA(this.instant) ?? null;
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
    this.instant += secondes;
    this.attiser(secondes);
    const pose = this.poseCourante();
    this.appliquer(pose);
    const barriere = this.barreContreLeCorps(pose);
    const charges = this.chargesLeLongDuCorps(pose);
    this.parures.forEach((parure) => parure.suivre(pose, secondes, barriere, charges));
    this.agres?.suivre(pose);
    this.orbite.accompagner(this.enFilature ? this.bassinAuSol(pose) : IMMOBILE);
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

  peindre(): void {
    this.orbite.placer();
    const { azimut, centre } = this.orbite;
    this.soleil.position
      .set(Math.sin(azimut - 0.75) * 3, 4.2, Math.cos(azimut - 0.75) * 3)
      .add(centre);
    this.soleil.target.position.copy(centre);
    this.scene.environmentRotation.y = azimut;
    this.agres?.effacerDevant(this.camera.position);
    this.rendu.domElement.style.opacity = `${1 - (this.moment?.voile ?? 0)}`;
    this.rendu.render(this.scene, this.camera);
  }

  fermer(): void {
    this.agres?.liberer();
    this.matieresDesAgres.liberer();
    this.sol.geometry.dispose();
    this.matiere.dispose();
    this.matiereDesEtoffes.dispose();
    this.chair.dispose();
    this.ombreDeLaChair.dispose();
    (this.sol.material as ShadowMaterial).dispose();
  }

  private monter(geste: Geste, charge: Charge): { deroule: Deroule; poses: CorpsPose[] } {
    this.enBarre =
      !!geste.porte && (charge === 'barre' || charge === 'guidee' || geste.attelage === 'barre');
    this.reculDeLaBarre =
      EPAISSEUR_DE_LA_BARRE + (geste.barreCoudee ? CREUX_DE_LA_BARRE_COUDEE : 0);
    this.enHalteres = charge === 'haltere' || charge === 'halteres';
    this.enBalancier = charge === 'kettlebell' || charge === 'kettlebells';
    const harmonieux = harmoniserLeGeste(geste, this.squelette);
    const deroule = new Deroule(harmonieux);
    this.deroule = deroule;
    this.vie = new Vie(deroule, MANIERES[this.fonderie.statue]);
    const sieges = (harmonieux.decor ?? []).filter((decor) => decor.type === 'banc').map(planDe);
    this.parures.forEach((parure) => parure.asseoirSur(sieges));
    this.allerA(0);
    const poses = this.posesDuGeste(deroule);
    const auPlusBas = Math.min(...poses.map(({ mains }) => mains.G.prise.y));
    this.joue = {
      geste: reglerLesCoussins(harmonieux, poses, this.squelette),
      charge,
      auPlusBas,
    };
    this.equiper(this.joue);
    this.momentFort = (this.rangLePlusParlant(poses) * deroule.duree) / ECHANTILLONS_DU_GESTE;
    this.contraction.mesurer(poses);
    this.orbite.viser(MathUtils.degToRad(geste.azimut ?? 35));
    return { deroule, poses };
  }

  private equiper({ geste, charge, auPlusBas }: GesteJoue): void {
    if (this.agres) {
      this.scene.remove(this.agres.groupe);
      this.agres.liberer();
    }
    this.agres = new Agres(
      geste,
      charge,
      this.matieresDesAgres,
      this.squelette,
      this.disques,
      auPlusBas < RAYON_DU_DISQUE_AU_SOL,
      auPlusBas,
    );
    this.scene.add(this.agres.groupe);
  }

  private allerA(instant: number): void {
    this.instant = instant;
    const { duree, images } = ELAN_DES_ETOFFES;
    const elan = Array.from({ length: images }, (_, rang) =>
      this.poserA(instant - duree * (1 - (rang + 1) / images)),
    );
    const barrieres = elan.map((pose) => this.barreContreLeCorps(pose));
    const charges = elan.map((pose) => this.chargesLeLongDuCorps(pose));
    this.parures.forEach((parure) => parure.installer(elan, duree / images, barrieres, charges));
  }

  private poserA(instant: number): CorpsPose {
    const { duree } = this.deroule!;
    return this.squelette.poser(this.vie!.poseA(((instant % duree) + duree) % duree));
  }

  private poseCourante(): CorpsPose {
    const poser = (decalage: number) =>
      this.squelette.poser(this.vie!.poseA(this.instant + decalage));
    return this.enBalancier ? sentirLePoids(poser) : poser(0);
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

  private fabriquerLaMain(cote: Cote): Mesh {
    const main = new Mesh(this.corps.main, this.matiere);
    main.castShadow = true;
    main.frustumCulled = false;
    if (cote === 'D') main.scale.x = -1;
    this.scene.add(main);
    return main;
  }

  private vetir(etoffe: Etoffe): Parure {
    const parure = new Parure(etoffe, this.squelette, this.ceinture);
    const forme = new SkinnedMesh(etoffe.geometrie, this.matiereDesEtoffes);
    forme.frustumCulled = false;
    forme.boundingSphere = VOLUME_DU_CORPS;
    forme.castShadow = true;
    forme.receiveShadow = true;
    forme.bind(new Skeleton(parure.os, parure.inverses), new Matrix4());
    this.scene.add(forme);
    return parure;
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

  private fondre(vivante: boolean): MeshStandardMaterial {
    const { patine } = this;
    const matiere = new MeshStandardMaterial({
      metalness: 0.94,
      normalMap: patine.sculptee ? this.fonderie.relief : null,
      side: DoubleSide,
    });
    const teintee = vivante && !!this.corps.peau.getAttribute('teinte');
    if (teintee) matiere.defines = { ...matiere.defines, TEINTEE: '' };
    matiere.customProgramCacheKey = () => `${patine.statue}-${vivante}`;
    matiere.onBeforeCompile = (nuanceur) => {
      if (vivante) this.animerLaChair(nuanceur);
      nuanceur.uniforms['chaleurs'] = this.chaleurs;
      nuanceur.uniforms['tensions'] = this.tensions;
      nuanceur.uniforms['jambesSerrees'] = this.jambesSerrees;
      nuanceur.uniforms['auBassin'] = this.auBassin;
      nuanceur.uniforms['tenue'] = this.tenue;
      nuanceur.uniforms['metal'] = { value: this.fonderie.metal };
      nuanceur.vertexShader = nuanceur.vertexShader
        .replace(
          '#include <common>',
          DECLARATIONS_DU_SOMMET +
            nuanceurDeLaCeinture(this.ceinture) +
            (vivante ? nuanceurDeLaChair(this.corps.chair) : ''),
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>\nvec3 lieuVivant = position;${vivante ? '\ncorriger(lieuVivant, objectNormal);' : ''}`,
        )
        .replace('#include <begin_vertex>', CHAUFFER_LE_SOMMET)
        .replace(
          '#include <project_vertex>',
          (vivante ? RENTRER_LA_CUISSE : PASSER_SOUS_LA_CEINTURE) + PORTER_L_ETOFFE_DEVANT,
        );
      nuanceur.fragmentShader = nuanceur.fragmentShader
        .replace('#include <common>', DECLARATIONS_DU_FRAGMENT)
        .replace('#include <map_fragment>', patine.peindre)
        .replace('#include <roughnessmap_fragment>', patine.rugosite)
        .replace('#include <metalnessmap_fragment>', patine.metal)
        .replace('#include <normal_fragment_maps>', patine.relever)
        .replace('#include <emissivemap_fragment>', patine.rougeoyer)
        .replace('#include <aomap_fragment>', patine.ombrer ?? '#include <aomap_fragment>');
    };
    return matiere;
  }

  private posesDuGeste(deroule: Deroule): CorpsPose[] {
    return Array.from({ length: ECHANTILLONS_DU_GESTE }, (_, i) =>
      this.squelette.poser(deroule.poseA((i * deroule.duree) / ECHANTILLONS_DU_GESTE)),
    );
  }

  private suivreLeBassin({ os }: CorpsPose): void {
    const { position, rotation } = os.get('bassin')!;
    const pivot = this.squelette.pivot('bassin');
    const cuisses = [os.get('cuisseBasG')!.rotation, os.get('cuisseBasD')!.rotation];
    this.tenue.value = tenueDeLaCeinture(cuisses, rotation);
    this.auBassin.value
      .compose(position, rotation, TAILLE_REELLE)
      .multiply(new Matrix4().makeTranslation(pivot.negate()))
      .invert();
  }

  private tendre(pose: CorpsPose): void {
    this.corps.muscles.forEach((muscle, rang) => {
      const effort = this.chaleurs.value[rang] * GONFLEMENT;
      this.tensions.value[rang] = effort * this.contraction.contraction(muscle, 'D', pose);
      this.tensions.value[16 + rang] = effort * this.contraction.contraction(muscle, 'G', pose);
    });
  }

  // WHY: une barre posée contre les cuisses écrase l'étoffe au lieu de s'y noyer.
  private barreContreLeCorps({ mains, os }: CorpsPose): Barriere | null {
    if (!this.enBarre || mains.G.tient !== mains.D.tient) return null;
    const point = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
    const milieu = (nom: string) =>
      ['G', 'D']
        .reduce((somme, cote) => somme.add(os.get(nom + cote)!.position), new Vector3())
        .multiplyScalar(0.5);
    const cuisses = new Line3(milieu('cuisseHaut'), milieu('jambe'));
    const versLeDehors = cuisses
      .closestPointToPoint(point, true, new Vector3())
      .negate()
      .add(point);
    if (versLeDehors.length() > LOIN_DES_CUISSES) return null;
    versLeDehors.setX(0).normalize();
    return { point: point.addScaledVector(versLeDehors, -this.reculDeLaBarre), versLeDehors };
  }

  // WHY: aux fentes, la jupe s'évase jusqu'aux mains. La main et son haltère la plaquent contre la cuisse.
  private chargesLeLongDuCorps({ mains }: CorpsPose): Obstacle[] {
    if (!this.enHalteres) return [];
    return Object.values(mains)
      .filter(({ tient }) => tient)
      .map(({ prise, axe }) => ({
        de: prise.clone().addScaledVector(axe, HALTERE_CONTRE_LA_JUPE.demiLongueur),
        a: prise.clone().addScaledVector(axe, -HALTERE_CONTRE_LA_JUPE.demiLongueur),
        rayons: [HALTERE_CONTRE_LA_JUPE.rayon, HALTERE_CONTRE_LA_JUPE.rayon],
      }));
  }

  private appliquer(pose: CorpsPose): void {
    calculerLesCoefficients(this.corps.chair, pose, this.coefficients.value);
    this.tendre(pose);
    this.suivreLeBassin(pose);
    this.jambesSerrees.value = 1 - MathUtils.smoothstep(ouvertureDesCuisses(pose), 0.45, 0.95);
    this.gonflerLaPoitrine();
    for (const os of this.os) {
      const place = pose.os.get(os.name);
      const taille = CAGE_QUI_RESPIRE.has(os.name) ? this.poitrine : TAILLE_REELLE;
      if (place) os.matrixWorld.compose(place.position, place.rotation, taille);
    }
    for (const cote of ['G', 'D'] as const) {
      const { poignet, orientation } = pose.mains[cote];
      const main = this.mains[cote];
      main.morphTargetInfluences = doserLaMain(pose.mains[cote]);
      main.position.copy(poignet);
      main.quaternion.copy(orientation);
    }
  }

  // WHY: les côtes s'ouvrent surtout vers l'avant, un peu sur les côtés, presque pas en hauteur.
  private gonflerLaPoitrine(): void {
    const souffle = this.vie?.souffle(this.instant) ?? 0;
    this.poitrine.set(1 + 0.006 * souffle, 1, 1 + 0.016 * souffle);
  }

  private attiser(secondes: number): void {
    const renfort = this.moment?.enPause ? {} : (this.moment?.renfort ?? {});
    const travail = this.moment?.travail ?? this.chaleursDuGeste;
    const part = Math.min(1, secondes / MONTEE_EN_CHALEUR);
    this.corps.muscles.forEach((muscle, rang) => {
      const visee = Math.max(travail[muscle] ?? 0, renfort[muscle] ?? 0);
      this.chaleurs.value[rang] += (visee - this.chaleurs.value[rang]) * part;
    });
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
    return (corps) => (this.enFilature ? this.bassinAuSol(corps) : IMMOBILE);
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
